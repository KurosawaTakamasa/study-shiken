/*
  ================================================================
  Lambda startCertSession：AWS 認定（CLF・SAA）の解答セッションを作り、その回の問題文だけを返す（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（AppSync の認可ルールで止め、念のためここでも requireSub で確かめる）
  受け取るもの：試験の ID（"clf" | "saa"）と、回の ID（clf-mock-01 など）
  返すもの：セッションの ID・回の情報・開始と終了の時刻・問題文の並び（正解・解説は入れない）

  AWS AI の startAifSession と同じ流れです。違いは、試験の ID を受け取り、その試験の回の中からだけ探すことです
  （exam が "clf" なのに SAA の回の ID を送られたら「見つからない」にする。_lib/cert.ts の getCertSet）。

  ■ 時刻はサーバーで決める
    開始の時刻と終了の時刻（deadline）は、画面から受け取らず、この Lambda が「サーバーの時刻」で決めます。
    画面から受け取ると、利用者が終了の時刻を好きなだけ先に延ばせてしまうためです。
    時間（分）も、回のデータ（CLF 90分・SAA 130分。packages/cert-core の試験の設定から作ったもの）を使います。

  ■ どの回でも解ける
    ログインしている人は、すべての回を解けます（ゲストの範囲の決まりは、ログインしない人だけのもの）。
*/

import { randomUUID } from "node:crypto";

import type { Schema } from "../../data/resource";
import { certQuestionsOf, getCertSet, requireExam, toPublicQuestion } from "../_lib/cert";
import { putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["startCertSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const set = getCertSet(exam, event.arguments.setId);
  if (!set) throw new Error("回が見つかりません");

  const now = new Date();
  const session = {
    // randomUUID ＝ 推測されにくいランダムな ID。他人のセッションの ID を当てられないようにする
    id: randomUUID(),
    exam,
    userId: sub,
    setId: set.id,
    startedAt: now.toISOString(),
    minutes: set.minutes,
    deadline: set.minutes === null ? null : new Date(now.getTime() + set.minutes * 60_000).toISOString(),
    answers: {},
    status: "in_progress",
  };
  // attribute_not_exists(id) ＝ 同じ id がまだないときだけ書く（万一 ID が重なっても上書きしない）
  await putModelItem(tableName("TABLE_CERT_SESSION"), "CertSession", session, "attribute_not_exists(id)");

  return {
    sessionId: session.id,
    exam,
    set: { id: set.id, mode: set.mode, domain: set.domain, number: set.number, title: set.title },
    startedAt: session.startedAt,
    minutes: set.minutes,
    deadline: session.deadline,
    // 画面に送るのは問題文・コード・選択肢・正解の数だけ（toPublicQuestion が正解・解説を取り除く）
    questions: certQuestionsOf(exam, set).map(toPublicQuestion),
  };
};
