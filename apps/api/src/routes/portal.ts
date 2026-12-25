/*
  ================================================================
  入口（study-shiken.com）のマイページ（Cloudflare 移行の CF-5）
  ================================================================
  今の Lambda を、D1（SQL のデータベース）に書き直したものです。
    - getPortalOverview … apps/fe/amplify/functions/portal-get-overview/handler.ts

  操作（ログインが必要。ゲストは 401）：
    POST /v1/getPortalOverview  {} … 入口のマイページの中身（apps/fe/shared/portal-overview.ts の PortalOverview）
      streak … 連続学習日数（試験をまたいで1つ。どの試験を解いても UserStats が更新される）
      exams  … 勉強している試験ごとの状況（基本情報 → AWS AI → CLF → SAA → AIB → 情報処理安全確保支援士 SC → G検定 → Python 3 実践試験。1問も解いていない試験は入れない）
      inProgress … 解いている途中の回（全部の試験をまとめて新しい順。答えた数と全部の数だけ。2026-12-06）
      homeLayout … ホームの「いま取り組んでいる試験」の並べ方（本人が選んだもの。なければ null。2026-12-14）
      examDates  … 試験ごとの受験日（近い順。2026-12-14。routes/exam-dates.ts）
    POST /v1/updatePortalHome  { layout } … ホームの並べ方を保存する（このファイルの下のほう）

  ■ 「解いている途中」を別の操作にせず、ここに入れた理由（2026-12-06）
    入口のホームとマイページは、どちらも開いたときに getPortalOverview を1回呼んでいます。
    ここに入れると、問い合わせを増やさずに、同じ骨組み（読み込み中の表示）のまま出せます。
    だれの分かの決め方（ログインの印）とサイトの URL の決め方（originsOf）も、ここにあるものをそのまま使えます。
    試験ごとの数え方は、各試験の一覧の操作と同じ部品（lib/in-progress.ts）を使うので、入口と各サイトで数がずれません。

  ■ このファイルは「DB から読む」だけ
    集計は apps/fe/shared/portal-overview-logic.ts（純粋な関数 ＝ 同じ入力なら必ず同じ結果を返し、外の世界を変えない関数。
    単体テストあり）に任せます。読む処理も、それぞれの試験のマイページの操作と同じ部品
    （lib/fe-records.ts・lib/aif.ts・lib/cert.ts・lib/streak.ts）を使い、試験のサイトのマイページと入口で、
    数え方がずれないようにしています。

  ■ だれの記録かは、ログインの印からだけ決める（CLAUDE.md ルール2）
    本人の ID は userIdOf(c) からだけ取り出し、どの表も SQL の WHERE userId = ? で絞ります。
    本文に userId などが入っていても使いません（使うと、他人の ID を名乗って、その人の記録を読めてしまうため）。
    今の Lambda も、画面から何も受け取らずに、AppSync が入れた sub（ログインした人の ID）で読んでいました。

  ■ CLF・SAA・AIB・SC・G検定（gk。2026-12-13）・Python 3 実践試験（pyj。2026-12-15）・AWS デベロッパー アソシエイト（dva。2026-12-21）は、同じ表（CertAttempt・CertAnswerHistory）に入っているので、試験ごとに exam で絞って読む
    絞らずに読むと、CLF の記録が SAA の1枚に数えられてしまうためです（lib/cert.ts の関数が WHERE exam = ? を付けます）。

  ■ 読まないもの（CLAUDE.md ルール1）
    正解・解説は一切読みません。集計には、解答の記録にある「正解したかどうか」だけで足ります。
    問題のファイル（同梱の JSON）からも、回の ID・名前・番号・分野だけを使います（allAifSetRefs・allCertSetRefs・listMockSetRefs）。

  ■ リンクの先の URL（env の FE_ORIGIN・AIF_ORIGIN・CLF_ORIGIN・SAA_ORIGIN・AIB_ORIGIN・SC_ORIGIN・GK_ORIGIN・PYJ_ORIGIN・DVA_ORIGIN）
    「次にやること」のリンクは、入口ではなく各試験のサイトを開くので、絶対 URL（https://〜 から書いた URL）で返します。
    環境ごとに開くべきサイトが違う（手元は開発サーバー、dev は dev 用のサイト）ので、cloudflare.config.ts が env で渡します。
    値が空のときは本番の URL を使います（設定し忘れても、本番の利用者が壊れたリンクを押すことがないように、本番を既定にしています）。

  ■ 今の Lambda との違い
    - 返す形は同じです（AppSync では AWSJSON の文字列でしたが、ここでは JSON の値のまま返します）。
    - 基本情報の問題の分類と模擬試験の回は、DynamoDB の表を端から読む（Scan）代わりに、同梱のファイルから引きます。
    - サイトの URL の終わりの「/」を取ってからリンクを作ります（設定に「/」付きで書いても「//」にならないように。originsOf）。
    - 合格の目安（pass）に、省ける項目 basis・mockCount・min・max・scaledPassScore を足しました（2026-12-06。
      docs/spec/20-glossary-badge-gauge.md の H-1・H-4）。値は「最近の模擬試験3回の平均と幅」になり、AWS 認定は本番の合格スコア
      （SAA は 720）も返します。計算は portal-overview-logic.ts の mockGauge。前の Lambda はこれらを返さないので、画面はなくても動きます。
*/

import { Hono } from "hono";

import { getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";

import { jstDate } from "../../../fe/shared/date";
import { mergeInProgress, type InProgressItem } from "../../../fe/shared/in-progress";
import { parsePortalHomeLayout, readPortalHomeLayout, type PortalHomeLayout } from "../../../fe/shared/portal-home";
import type { PortalExamOverview, PortalOverview } from "../../../fe/shared/portal-overview";
import { aifOverview, certOverview, DEFAULT_ORIGINS, feOverview, portalOverview } from "../../../fe/shared/portal-overview-logic";
import { displayStreak } from "../../../fe/shared/streak";
import type { AppEnv, Bindings } from "../env";
import { allAifSetRefs, listOwnAifAttempts, listOwnAifHistory } from "../lib/aif";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { userInput } from "../lib/errors";
import { readBody } from "../lib/request";
import { allCertSetRefs, listOwnCertAttempts, listOwnCertHistory } from "../lib/cert";
import { readExamDates } from "./exam-dates";
import { listAifInProgress, listCertInProgress, listFeInProgress } from "../lib/in-progress";
import { listMockSetRefs, listQuestionMetas } from "../lib/fe-content";
import { listHistory, listOwnAttempts } from "../lib/fe-records";
import { readStreak } from "../lib/streak";

export const portalRoutes = new Hono<AppEnv>();

/**
 * 入口のマイページの中身を返す。
 *   1. 本人の記録（基本情報・AWS AI・CLF・SAA・AIB・連続学習日数）を、同時に D1 から読む
 *   2. 試験ごとの1枚分を、各試験のマイページと同じ決まりでまとめる（勉強していない試験は null → 入れない）
 *   3. 連続学習日数は、今日（日本の日付）から見た表示用の値にする（昨日までに途切れていれば 0 日）
 *
 * 受け取るもの：なし（だれの記録かは、ログインの印で決める。本文は読まない）
 * 返すもの：PortalOverview
 */
portalRoutes.post("/getPortalOverview", async (c) => {
  // 本人の ID を取り出す（ゲストならここで 401）。本文から届く値ではなく、ログインの印の値を使う
  const userId = userIdOf(c);
  const db = c.env.DB;

  /*
    全部の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）。
    だれも解いていない試験があっても、解いたかどうかは記録を読むまで分からないので、ここでは全部を読みます
    （どれも「本人の行だけ」を索引で読むので、待ち時間はほとんど増えません）。
  */
  const [feAttempts, feHistory, aifAttempts, aifHistory, clf, saa, aib, sc, gk, pyj, dva, streakState, homeLayout, examDates, inProgressLists] = await Promise.all([
    listOwnAttempts(db, userId),
    listHistory(db, userId),
    listOwnAifAttempts(db, userId),
    listOwnAifHistory(db, userId),
    // AWS 認定。同じ表に3つの試験の記録があるので、試験ごとに exam で絞って読む
    readCertRecords(db, userId, "clf"),
    readCertRecords(db, userId, "saa"),
    readCertRecords(db, userId, "aib"),
    readCertRecords(db, userId, "sc"), // 情報処理安全確保支援士 科目A-2（2026-12-05）
    readCertRecords(db, userId, "gk"), // G検定（2026-12-13 の GK-4）
    readCertRecords(db, userId, "pyj"), // Python 3 実践試験（2026-12-15 の PY-4）
    readCertRecords(db, userId, "dva"), // AWS デベロッパー アソシエイト（2026-12-21）
    readStreak(db, userId),
    readHomeLayout(db, userId), // ホームの並べ方（2026-12-14）
    readExamDates(db, userId), // 試験ごとの受験日（2026-12-14。routes/exam-dates.ts）
    // 解いている途中の回（試験ごと。どれも WHERE userId = 本人 で読む）
    Promise.all([
      listFeInProgress(db, userId),
      listAifInProgress(db, userId),
      listCertInProgress(db, userId, "clf"),
      listCertInProgress(db, userId, "saa"),
      listCertInProgress(db, userId, "aib"),
      listCertInProgress(db, userId, "sc"),
      listCertInProgress(db, userId, "gk"),
      listCertInProgress(db, userId, "pyj"),
      listCertInProgress(db, userId, "dva"),
    ]),
  ]);

  const origins = originsOf(c.env);

  const overview: PortalOverview = portalOverview(streakState ? displayStreak(streakState, jstDate(new Date())) : null, [
    feOverview({
      // 集計に使う項目だけにする（score は、古い記録で入っていないことがあるので、数でなければ null にそろえる）
      attempts: feAttempts.map((a) => ({
        setId: a.setId,
        mode: a.mode,
        correctCount: a.correctCount,
        total: a.total,
        score: typeof a.score === "number" ? a.score : null,
        submittedAt: a.submittedAt,
      })),
      history: feHistory,
      // 問題の分類と模擬試験の回は、同梱のファイルから引く（正解・解説は入っていない）
      metas: listQuestionMetas(),
      mockSets: listMockSetRefs(),
      origin: origins.fe,
    }),
    aifOverview({ attempts: aifAttempts, history: aifHistory, sets: allAifSetRefs(), origin: origins.aif }),
    certCard("clf", clf, origins.clf),
    certCard("saa", saa, origins.saa),
    certCard("aib", aib, origins.aib),
    certCard("sc", sc, origins.sc),
    certCard("gk", gk, origins.gk),
    certCard("pyj", pyj, origins.pyj),
    certCard("dva", dva, origins.dva),
  ]);
  // 途中の回のリンクは、入口ではなく各試験のサイトで開くので、そのサイトの絶対 URL にする
  overview.inProgress = mergeInProgress(inProgressLists).map((item) => withOrigin(item, origins));
  overview.homeLayout = homeLayout;
  overview.examDates = examDates;
  const sme = await db.prepare("SELECT COUNT(DISTINCT questionId) AS tried, SUM(correct) AS correct, COUNT(*) AS total FROM SmeHistory WHERE userId=?").bind(userId).first<{tried:number;correct:number;total:number}>();
  if (sme?.total) overview.sme = sme;
  return c.json(overview);
});

/**
 * 本人が選んだ、ホームの「いま取り組んでいる試験」の並べ方を読む。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 並べ方。まだ選んでいない（または保存した文字が壊れている）なら null
 */
async function readHomeLayout(db: D1Database, userId: string): Promise<PortalHomeLayout | null> {
  const row = await db.prepare("SELECT portalHome FROM UserSettings WHERE id = ?").bind(userId).first<{ portalHome: string | null }>();
  return readPortalHomeLayout(row?.portalHome);
}

/**
 * POST /v1/updatePortalHome … ホームの並べ方を保存する（2026-12-14）。
 *   本文 { layout: { order: [...], hidden: [...] } } … その並べ方を覚える
 *   本文 { layout: null }                          … 覚えた並べ方を消す（最近解いた順に戻す）
 * 返すもの：{ homeLayout }（保存したあとの並べ方）
 *
 * ■ セキュリティ
 *   だれの設定かは、ログインの印から取り出した ID だけで決めます（本文の userId などは読まない）。
 *   並べ方の形（知らない試験の ID・重なり・数）は、保存する前にサーバーで必ず確かめます（parsePortalHomeLayout）。
 *   確かめた値を JSON にし直してから書くので、本文の文字をそのまま表に入れることはありません。
 */
portalRoutes.post("/updatePortalHome", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const layout = body.layout === null ? null : userInput(() => parsePortalHomeLayout(body.layout));
  const at = nowIso(new Date());
  // 行がなければ作り、あれば portalHome だけを書き換える（受験日・文字の大きさは変えない。settings.ts と同じ書き方）
  await c.env.DB.prepare(
    `INSERT INTO UserSettings (id, userId, portalHome, createdAt, updatedAt)
     VALUES (?1, ?1, ?2, ?3, ?3)
     ON CONFLICT (id) DO UPDATE SET portalHome = ?2, updatedAt = ?3`,
  )
    .bind(userId, layout ? JSON.stringify(layout) : null, at)
    .run();
  return c.json({ homeLayout: await readHomeLayout(c.env.DB, userId) });
});

/**
 * 本人の、AWS 認定の試験1つ分の記録（受験と解答の記録）を読む。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @param exam 試験の ID（"clf"・"saa"・"aib"。画面から届いた値ではなく、このファイルに書いた値）
 * @returns 受験（新しい順）と解答の記録。どちらも、その試験の行だけ
 */
async function readCertRecords(db: D1Database, userId: string, exam: ExamId) {
  const [attempts, history] = await Promise.all([listOwnCertAttempts(db, userId, exam), listOwnCertHistory(db, userId, exam)]);
  return { attempts, history };
}

/**
 * AWS 認定の試験1つ分の1枚をまとめる（決まりは apps/fe/shared/portal-overview-logic.ts の certOverview）。
 *
 * @param exam 試験の ID
 * @param records 本人の、その試験の記録（readCertRecords の結果）
 * @param origin その試験のサイトの URL
 * @returns 1枚分。1問も解いていなければ null
 */
function certCard(exam: ExamId, records: Awaited<ReturnType<typeof readCertRecords>>, origin: string): PortalExamOverview | null {
  return certOverview({
    spec: getExamSpec(exam),
    attempts: records.attempts,
    history: records.history,
    sets: allCertSetRefs(exam),
    origin,
  });
}

/**
 * 途中の回のリンク（"/sets/…"）を、その試験のサイトの絶対 URL にする。
 *
 * @param item 各試験の一覧の1つ（href はサイトの中の道）
 * @param origins 試験ごとのサイトの URL（originsOf の結果）
 * @returns href を絶対 URL にしたもの
 */
function withOrigin(item: InProgressItem, origins: Record<keyof typeof DEFAULT_ORIGINS, string>): InProgressItem {
  return { ...item, href: `${origins[item.exam]}${item.href}` };
}

/**
 * 「次にやること」のリンクに使う、各試験のサイトの URL を決める。
 * env の値が空（設定し忘れ）なら、本番の URL を使います（壊れたリンクを返さないため）。
 * 終わりの「/」は取ります（"https://…/" + "/sets/…" で「//」にならないように）。
 *
 * @param env Worker の環境（cloudflare.config.ts で渡した値）
 * @returns 試験ごとの URL
 */
function originsOf(env: Bindings): Record<keyof typeof DEFAULT_ORIGINS, string> {
  const pick = (value: string | undefined, fallback: string) => (value || fallback).replace(/\/+$/, "");
  return {
    fe: pick(env.FE_ORIGIN, DEFAULT_ORIGINS.fe),
    aif: pick(env.AIF_ORIGIN, DEFAULT_ORIGINS.aif),
    clf: pick(env.CLF_ORIGIN, DEFAULT_ORIGINS.clf),
    saa: pick(env.SAA_ORIGIN, DEFAULT_ORIGINS.saa),
    aib: pick(env.AIB_ORIGIN, DEFAULT_ORIGINS.aib),
    sc: pick(env.SC_ORIGIN, DEFAULT_ORIGINS.sc),
    gk: pick(env.GK_ORIGIN, DEFAULT_ORIGINS.gk),
    pyj: pick(env.PYJ_ORIGIN, DEFAULT_ORIGINS.pyj),
    dva: pick(env.DVA_ORIGIN, DEFAULT_ORIGINS.dva),
  };
}
