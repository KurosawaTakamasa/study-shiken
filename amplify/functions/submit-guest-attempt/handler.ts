/*
  ================================================================
  Lambda submitGuestAttempt：ゲストの解答を採点する（無料セットのみ。保存しない）
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー
  受け取るもの：セットID、解答、かかった時間（秒。表示用）
  返すもの：採点結果、問題本文、正解・解説

  M1 の Server Action（src/app/exam/actions.ts の gradeGuestAttempt）を置き換えるものです。
  無料セット以外は断ります。有料セットの正解・解説を、ログインせずに取れないようにするためです。

  ゲストの時間の管理はブラウザで行い、結果も保存しないので、ここでは締め切りを確かめません
  （02-data-model.md 2-7 の最後）。シェア用の署名つきトークン（2-5）は M12 で足します。
*/

import { parseAnswers } from "../../../shared/answers";
import type { Schema } from "../../data/resource";
import { getBodies, getExamSet, getKeys } from "../_lib/db";
import { gradeSet } from "../_lib/grading";

/** かかった時間（表示用）の上限。1日を超える値は1日にする */
const MAX_DURATION_SEC = 24 * 60 * 60;

export const handler: Schema["submitGuestAttempt"]["functionHandler"] = async (event) => {
  const set = await getExamSet(event.arguments.setId);
  if (!set) throw new Error("セットが見つかりません");
  if (!set.isFree) throw new Error("このセットは、ログインして有料会員になると解けます");

  const bodies = await getBodies(set.questionIds);
  const answers = parseAnswers(event.arguments.answers, bodies.map((b) => b.optionCount));
  const keys = await getKeys(set.questionIds);
  const result = gradeSet(set.mode, bodies, keys, answers);

  // かかった時間は表示に使うだけ。数でなければ 0 にし、極端な値は上限までにする
  const sec = event.arguments.durationSec;
  const durationSec = typeof sec === "number" && Number.isFinite(sec) ? Math.min(Math.max(0, sec), MAX_DURATION_SEC) : 0;

  return {
    setId: set.id,
    title: set.title,
    result,
    bodies,
    keys,
    durationSec,
    submittedAt: new Date().toISOString(),
  };
};
