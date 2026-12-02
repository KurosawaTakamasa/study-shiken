/*
  ================================================================
  基本情報：問題の誤り報告・評価と、その管理画面の操作（Cloudflare 移行の CF-4）
  ================================================================
  docs/spec/03-features.md 5章。今の次の処理を、D1 に書き直したものです。
    - Lambda createReport（apps/fe/amplify/functions/create-report/handler.ts）
    - Lambda rateQuestion（apps/fe/amplify/functions/rate-question/handler.ts）
    - 画面が AppSync のモデル（Report・Rating）を直接読み書きしていた処理（apps/fe/src/lib/api.ts の
      fetchMyRatings・fetchAllReports・updateReportStatus・fetchAllRatings）。
      新しい API では、画面から表を直接読むしくみがないので、操作として足しました。

  操作：
    POST /v1/createReport        … 誤りを報告する（ログインした人）。{ questionId, category, comment } → { id, createdAt }
    POST /v1/rateQuestion        … 問題を星1〜5で評価する（ログインした人）。{ questionId, score } → { questionId, score }
    POST /v1/listMyRatings       … 本人の評価の一覧（ログインした人）。{} → { [問題ID]: 星の数 }
    POST /v1/listReports         … すべての報告（管理者だけ）。{} → [{ id, questionId, category, comment, status, createdAt }]（新しい順）
    POST /v1/updateReportStatus  … 報告の状態を変える（管理者だけ）。{ id, status } → { id, status }
    POST /v1/listRatings         … すべての評価（管理者だけ）。{} → [{ questionId, score }]

  ■ セキュリティ
    - だれの報告・評価かは、ログインの印から取り出した ID（userIdOf）だけで決めます。本文に userId を入れても使いません
      （使うと、他人になりすまして報告したり、他人の評価を書き換えたりできてしまうため。CLAUDE.md ルール2）。
    - ゲスト（ログインしていない人）は報告も評価もできません。いたずらの大量投稿を減らすためです。
    - 管理者だけの操作は requireAdmin で確かめます。今は AppSync の認可ルール（allow.group("admin")）が
      していた確かめを、この API が自分で行います。画面で管理画面を隠すだけでは、だれでも API を直接呼べるためです。
    - 種類・文字数・星の数は、今までと同じ apps/fe/shared/feedback.ts の関数で、サーバー側で必ず確かめます。
    - ログには報告の ID だけを書きます（コメントの中身や利用者の情報は書かない。CLAUDE.md ルール3 の考え方）。
*/

import { Hono } from "hono";

import {
  decideReportLimit,
  ratingId,
  REPORT_STATUSES,
  reportMail,
  type ReportCategory,
  type ReportLimitState,
  type ReportRow,
  type ReportStatus,
  validateReport,
  validateScore,
} from "../../../fe/shared/feedback";
import type { AppEnv } from "../env";
import { requireAdmin, userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { ApiError, userInput } from "../lib/errors";
import { questionExists } from "../lib/fe-content";
import { readBody } from "../lib/request";

export const feFeedbackRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------
// 誤り報告（createReport）
// ---------------------------------------------------------------

/**
 * 連続投稿の制限に使う値を、本人の UserStats から読む。
 * 連続学習日数（lib/streak.ts）と同じ行に入っているが、ここでは制限の3つの項目だけを読む。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @returns 制限の値。まだ UserStats の行がなければ null
 */
async function readLimitState(db: D1Database, userId: string): Promise<ReportLimitState | null> {
  return await db
    .prepare("SELECT lastReportAt, reportDay, reportCount FROM UserStats WHERE id = ?")
    .bind(userId)
    .first<ReportLimitState>();
}

/**
 * 制限に使う値を書く。読んだときから lastReportAt が変わっていないときだけ書く（楽観的ロック）。
 *
 * ■ なぜ条件を付けるのか
 *   制限の判定は「今の値を読む → 判定する → 新しい値を書く」の順に行います。同じ人が2つのタブから
 *   ほぼ同時に送ると、両方が「まだ送っていない」と読み、制限をすり抜けるおそれがあります。
 *   そこで、書く SQL に「lastReportAt が読んだときと同じなら」という条件（WHERE）を付けます。
 *   先に書いたほうだけが書き換えられ、後のほうは1行も変わらない（meta.changes が 0）ので、断れます。
 *   （「読んだときから変わっていなければ書く」というぶつかりの防ぎ方を、楽観的ロックと呼びます。
 *    今の Lambda では DynamoDB の ConditionExpression で同じことをしていました）
 *
 * INSERT … ON CONFLICT (id) DO UPDATE … WHERE ＝「行がなければ作り、あれば条件に合うときだけ書き換える」。
 * UserStats は連続学習日数と共有の行なので、書き換えるのは制限の3つの項目と updatedAt だけです
 * （currentStreak などはそのまま残す）。
 * `lastReportAt IS ?` の IS は、NULL どうしも「同じ」とみなす比べ方です（まだ報告したことがない人は NULL のため）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param prevLastReportAt 読んだときの lastReportAt（なければ null）
 * @param next 書く値（shared/feedback.ts の decideReportLimit が決めたもの）
 * @param at 今の時刻（ISO 8601）
 * @returns 書けたら true、ほかの報告が先に書いていて書けなかったら false
 */
async function writeLimitState(
  db: D1Database,
  userId: string,
  prevLastReportAt: string | null,
  next: { lastReportAt: string; reportDay: string; reportCount: number },
  at: string,
): Promise<boolean> {
  const res = await db
    .prepare(
      `INSERT INTO UserStats (id, userId, lastReportAt, reportDay, reportCount, createdAt, updatedAt)
       VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT (id) DO UPDATE SET
         lastReportAt = excluded.lastReportAt,
         reportDay    = excluded.reportDay,
         reportCount  = excluded.reportCount,
         updatedAt    = excluded.updatedAt
       WHERE UserStats.lastReportAt IS ?6`,
    )
    .bind(userId, next.lastReportAt, next.reportDay, next.reportCount, at, prevLastReportAt)
    .run();
  // 作った・書き換えた行の数。条件に合わなければ 0
  return res.meta.changes === 1;
}

/**
 * 誤りを報告する。
 *
 * 手順：
 *   1. ログインしているかを確かめる（画面でフォームを隠すだけにしない）
 *   2. 中身を確かめる（種類・文字数）。問題が本番の問題の中にあるかも確かめる
 *   3. 連続投稿の制限（1分に1件、1日10件まで）を確かめ、UserStats に「最後に報告した時刻・今日の件数」を書く
 *   4. Report に保存する（状態は open ＝ 未対応）
 *   5. 管理者にメールで知らせる
 *
 * ■ 5 のメールが送れなかったとき
 *   報告そのものは保存できているので、利用者にはエラーにせず「受け付けました」と返します。
 *   メールは管理者向けのお知らせにすぎず、送れなくても報告は管理画面で見られるためです。
 *   そのため、送るのは c.var.sendMailSafely（送れなくても例外を投げない関数。app.ts）に任せます。
 *
 * 受け取る値：{ questionId, category, comment（省略できる） }
 * 返す値：{ id（報告の ID）, createdAt }
 */
feFeedbackRoutes.post("/createReport", async (c) => {
  // 1. だれの報告かは、本文ではなくログインの印で決める
  const userId = userIdOf(c);
  const body = await readBody(c);

  // 2. 中身を確かめる（どれも回数には数えない。誤りを直して送り直せるように、制限より先に確かめる）
  const { category, comment } = userInput(() => validateReport(body.category, body.comment));
  if (!questionExists(body.questionId)) throw new ApiError(404, "問題が見つかりません");
  const questionId = body.questionId as string;

  // 3. 連続投稿の制限。締め切りの判定と同じく、時刻は画面ではなくサーバーの時計で決める（画面の時計は書き換えられるため）
  const now = new Date();
  const at = nowIso(now);
  const state = await readLimitState(c.env.DB, userId);
  const decision = decideReportLimit(state, now);
  if (!decision.ok) throw new ApiError(429, decision.message);
  const written = await writeLimitState(c.env.DB, userId, state?.lastReportAt ?? null, decision.next, at);
  // ほかのタブの報告と同時になった（先に書かれた）ときは、「1分おいて」と同じ文言で断る
  if (!written) throw new ApiError(429, "続けて報告するときは、1分ほど時間をおいてください");

  // 4. 保存する。id は crypto.randomUUID（推測されにくい、でたらめな ID。Workers に最初から入っている）
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO Report (id, userId, questionId, category, comment, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, 'open', ?, ?)`,
  )
    .bind(id, userId, questionId, category, comment, at, at)
    .run();
  // ログには報告の ID だけ（コメントの中身や、だれが送ったかは書かない）
  console.log(`誤り報告を受け付けました（報告 ${id}）`);

  // 5. 管理者へのお知らせ（宛先の設定が空なら送らない。手元の開発などで、設定していないとき）
  const to = c.env.ADMIN_NOTICE_EMAIL;
  if (to) {
    // テキストのメールにする理由と、利用者のメールアドレスを載せない理由は、shared/feedback.ts の reportMail
    const mail = reportMail({ id, questionId, category, comment }, `${c.env.FE_ORIGIN}/admin/reports`);
    await c.var.sendMailSafely({ to, subject: mail.subject, text: mail.body });
  } else {
    console.warn(`通知メールの宛先の設定がないため、送りませんでした（報告 ${id}）`);
  }

  return c.json({ id, createdAt: at });
});

// ---------------------------------------------------------------
// 評価（rateQuestion・listMyRatings）
// ---------------------------------------------------------------

/**
 * 問題を星1〜5で評価する。
 *
 * ■ 1人1問1件（2回目は上書き）
 *   評価の id を「<本人の ID>#<問題ID>」にしているので（shared/feedback.ts の ratingId）、
 *   同じ人が同じ問題をもう一度評価すると、同じ id の行を書き換えることになり、前の評価が上書きされます。
 *   件数が増えないので、誤り報告のような連続投稿の制限はかけていません（M10 の計画で開発者の了承済み）。
 *
 * ■ createdAt を上書きしない
 *   INSERT … ON CONFLICT (id) DO UPDATE で、書き換えるのは score と updatedAt だけにしています。
 *   最初に評価した日時（createdAt）を残しておくためです。
 *
 * 受け取る値：{ questionId, score }
 * 返す値：{ questionId, score }
 */
feFeedbackRoutes.post("/rateQuestion", async (c) => {
  // だれの評価かは、本文ではなくログインの印で決める（他人の評価を書き換えられないように）
  const userId = userIdOf(c);
  const body = await readBody(c);
  const score = userInput(() => validateScore(body.score));
  if (!questionExists(body.questionId)) throw new ApiError(404, "問題が見つかりません");
  const questionId = body.questionId as string;

  const at = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO Rating (id, userId, questionId, score, createdAt, updatedAt)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT (id) DO UPDATE SET score = excluded.score, updatedAt = excluded.updatedAt`,
  )
    .bind(ratingId(userId, questionId), userId, questionId, score, at)
    .run();

  return c.json({ questionId, score });
});

/**
 * 本人の評価の一覧を返す（解説の画面で「前に付けた星」を出すため）。
 * 読むのは、ログインの印の ID の行だけです（他人の評価は返さない）。
 *
 * 受け取る値：{}
 * 返す値：{ [問題ID]: 星の数 }（まだ評価していなければ {}）
 */
feFeedbackRoutes.post("/listMyRatings", async (c) => {
  const userId = userIdOf(c);
  const { results } = await c.env.DB.prepare("SELECT questionId, score FROM Rating WHERE userId = ?")
    .bind(userId)
    .all<{ questionId: string; score: number }>();
  const scores: Record<string, number> = {};
  for (const r of results) scores[r.questionId] = r.score;
  return c.json(scores);
});

// ---------------------------------------------------------------
// 管理画面（管理者だけ）
// ---------------------------------------------------------------

/**
 * すべての誤り報告を、新しい順に返す（管理画面の一覧。絞り込みは画面の filterReports で行う）。
 * 報告した人の ID は返しません（管理に必要なのは「どの問題の、どんな報告か」だけのため）。
 *
 * 受け取る値：{}
 * 返す値：[{ id, questionId, category, comment, status, createdAt }]
 */
feFeedbackRoutes.post("/listReports", async (c) => {
  requireAdmin(c);
  const { results } = await c.env.DB.prepare(
    "SELECT id, questionId, category, comment, status, createdAt FROM Report ORDER BY createdAt DESC",
  ).all<{
    id: string;
    questionId: string;
    category: ReportCategory | null;
    comment: string | null;
    status: ReportStatus | null;
    createdAt: string;
  }>();
  // 空の項目は、今の画面（fetchAllReports）と同じ値で埋める
  const rows: ReportRow[] = results.map((r) => ({
    id: r.id,
    questionId: r.questionId,
    category: r.category ?? "other",
    comment: r.comment ?? "",
    status: r.status ?? "open",
    createdAt: r.createdAt,
  }));
  return c.json(rows);
});

/**
 * 誤り報告の状態（未対応・対応中・対応済み）を変える。
 *
 * 受け取る値：{ id（報告の ID）, status（open・in_progress・done のどれか） }
 * 返す値：{ id, status }
 * 断る場合：状態が決まった値でない → 400、その id の報告がない → 404
 */
feFeedbackRoutes.post("/updateReportStatus", async (c) => {
  requireAdmin(c);
  const body = await readBody(c);
  const status = body.status;
  if (typeof status !== "string" || !(REPORT_STATUSES as readonly string[]).includes(status)) {
    throw new ApiError(400, "状態の値が正しくありません");
  }
  if (typeof body.id !== "string") throw new ApiError(404, "報告が見つかりません");

  const res = await c.env.DB.prepare("UPDATE Report SET status = ?, updatedAt = ? WHERE id = ?")
    .bind(status, nowIso(), body.id)
    .run();
  // 書き換えた行が 0 ＝ その id の報告がない
  if (res.meta.changes === 0) throw new ApiError(404, "報告が見つかりません");
  return c.json({ id: body.id, status });
});

/**
 * すべての評価を返す（管理画面で、問題ごとの平均を出すため。まとめるのは画面の summarizeRatings）。
 * だれが付けたかは返しません。
 *
 * 受け取る値：{}
 * 返す値：[{ questionId, score }]
 */
feFeedbackRoutes.post("/listRatings", async (c) => {
  requireAdmin(c);
  const { results } = await c.env.DB.prepare("SELECT questionId, score FROM Rating").all<{
    questionId: string;
    score: number;
  }>();
  return c.json(results);
});
