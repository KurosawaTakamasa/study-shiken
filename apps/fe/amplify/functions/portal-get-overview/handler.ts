/*
  ================================================================
  Lambda getPortalOverview：入口（study-shiken.com）のマイページの中身を返す（2026-11-29。docs/spec/10-multi-exam.md 9-11）
  ================================================================
  だれが呼べるか：ログインしている人（認可ルール allow.authenticated()。この中でも requireSub で確かめる）
  受け取るもの：なし（「だれの記録か」は、画面から受け取らずに event.identity の sub で決める）
  返すもの（shared/portal-overview.ts の PortalOverview）：
    streak … 連続学習日数（試験をまたいで1つ。基本情報と AWS AI のどちらを解いても UserStats が更新される）
    exams  … 勉強している試験ごとの状況（基本情報 → AWS AI → CLF → SAA。1問も解いていない試験は入れない）
             CLF・SAA（AWS 認定。AWS-7。2026-12-02）は Cert* の表から、試験ごとに exam で絞って読む

  ■ このファイルは「DB から読む」だけ
    集計は shared/portal-overview-logic.ts（純粋な関数。単体テストあり）に任せます。
    読む処理も、それぞれのマイページの Lambda と同じ関数（_lib/db.ts・_lib/aif-attempts.ts・_lib/aif.ts・_lib/streak.ts）を使い、
    試験のサイトのマイページと入口で、数え方がずれないようにしています。

  ■ 読まないもの
    正解・解説（QuestionKey）は読みません（権限も付けていない。amplify/backend.ts）。
    集計には、解答の記録にある「正解したかどうか」だけで足ります。
    AWS AI の問題は Lambda に同梱した aif-pool.json にあり、ここでは回の名前と番号だけを使います（正解・解説は返さない）。

  ■ リンクの先の URL（環境変数 FE_ORIGIN・AIF_ORIGIN・CLF_ORIGIN・SAA_ORIGIN）
    「次にやること」のリンクは、入口ではなく各試験のサイトを開くので、絶対 URL（https://〜 から書いた URL）で返します。
    環境ごとに開くべきサイトが違う（sandbox は手元の開発サーバー、dev ブランチは dev-fe・dev-aif）ので、
    amplify/backend.ts が環境変数で渡します。渡されていないときは本番の URL を使います
    （設定し忘れても、本番の利用者が壊れたリンクを押すことがないように、本番を既定にしています）。
*/

import { jstDate } from "../../../shared/date";
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";

import { aifOverview, certOverview, DEFAULT_ORIGINS, feOverview, portalOverview } from "../../../shared/portal-overview-logic";
import type { PortalOverview } from "../../../shared/portal-overview";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { allAifSetRefs, listOwnAifHistory } from "../_lib/aif";
import { listOwnAifAttempts } from "../_lib/aif-attempts";
import { allCertSetRefs, listOwnCertHistory } from "../_lib/cert";
import { listOwnCertAttempts } from "../_lib/cert-attempts";
import { listHistory, listMockSetRefs, listOwnAttempts, listQuestionMetas } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { readStreak } from "../_lib/streak";

export const handler: Schema["getPortalOverview"]["functionHandler"] = async (event) => {
  // 本人の sub を取り出す（ゲストならここでエラー）。画面から届く値ではなく、AppSync が入れた値を使う
  const sub = requireSub(event.identity);

  /*
    両方の試験の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）。
    基本情報の問題の分類（Scan）と模擬試験の回の一覧（Scan）は、基本情報を解いたことがある人のぶんだけ読めばよいが、
    解いたかどうかは記録を読むまで分からないので、ここでは一緒に読む（どちらも小さな表で、待ち時間を増やさないため）。
  */
  const [
    feAttempts,
    feHistory,
    metas,
    mockSets,
    aifAttempts,
    aifHistory,
    clfAttempts,
    clfHistory,
    saaAttempts,
    saaHistory,
    streakState,
  ] = await Promise.all([
    listOwnAttempts(sub),
    listHistory(sub),
    listQuestionMetas(),
    listMockSetRefs(),
    listOwnAifAttempts(sub),
    listOwnAifHistory(sub),
    // AWS 認定（AWS-7）。同じ表に2つの試験の記録があるので、試験ごとに exam で絞って読む
    listOwnCertAttempts(sub, "clf"),
    listOwnCertHistory(sub, "clf"),
    listOwnCertAttempts(sub, "saa"),
    listOwnCertHistory(sub, "saa"),
    readStreak(sub),
  ]);

  const origins = {
    fe: process.env.FE_ORIGIN || DEFAULT_ORIGINS.fe,
    aif: process.env.AIF_ORIGIN || DEFAULT_ORIGINS.aif,
    clf: process.env.CLF_ORIGIN || DEFAULT_ORIGINS.clf,
    saa: process.env.SAA_ORIGIN || DEFAULT_ORIGINS.saa,
  };

  const overview: PortalOverview = portalOverview(streakState ? displayStreak(streakState, jstDate(new Date())) : null, [
    feOverview({
      attempts: feAttempts.map((a) => ({
        setId: a.setId,
        mode: a.mode,
        correctCount: a.correctCount,
        total: a.total,
        score: typeof a.score === "number" ? a.score : null,
        submittedAt: a.submittedAt,
      })),
      history: feHistory,
      metas,
      mockSets,
      origin: origins.fe,
    }),
    aifOverview({ attempts: aifAttempts, history: aifHistory, sets: allAifSetRefs(), origin: origins.aif }),
    certOverview({
      spec: getExamSpec("clf"),
      attempts: clfAttempts,
      history: clfHistory,
      sets: allCertSetRefs("clf"),
      origin: origins.clf,
    }),
    certOverview({
      spec: getExamSpec("saa"),
      attempts: saaAttempts,
      history: saaHistory,
      sets: allCertSetRefs("saa"),
      origin: origins.saa,
    }),
  ]);
  return overview;
};
