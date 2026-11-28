/*
  ================================================================
  Lambda submitGuestAttempt：ゲストの解答を採点する（保存しない）
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー
  受け取るもの：セットID、解答、かかった時間（秒。表示用）
  返すもの：採点結果、問題本文、正解・解説、シェア用の署名つきトークン（shareToken。M12）

  M1 の Server Action（src/app/exam/actions.ts の gradeGuestAttempt）を置き換えるものです。
  2026-11-16 に有料プランをやめ、すべてのセットを無料にしました。ただし、ゲストが解けるのは
  模擬試験の第1〜3回と練習の第1〜5回だけなので（shared/guest-access.ts）、それ以外の回は、ゲストからは採点しません。
  getSet で本文を断っていても、この API は直接呼べるので、ここでも確かめます（CLAUDE.md の「絶対に守るルール」2）。
  ログインしている人は、ふだんは submitAttempt を使いますが、この API を呼んでもかまわないので、どの回も採点します。

  ゲストの時間の管理はブラウザで行い、結果も保存しないので、ここでは締め切りを確かめません
  （02-data-model.md 2-7 の最後）。

  ■ シェア用の署名つきトークン（M12。02-data-model.md 2-5）
    ゲストの結果はサーバーに保存しないので、あとで結果カード（createShareCard）を作るときに
    「本当にその点数だったか」を確かめられません。そこで、採点した結果の数値に秘密の鍵で署名したトークンを一緒に返し、
    createShareCard はその署名を確かめてからカードを作ります（_lib/share-token.ts）。
*/

import { parseAnswers } from "../../../shared/answers";
import { GUEST_LOGIN_REQUIRED_MESSAGE, isGuestSet } from "../../../shared/guest-access";
import type { Schema } from "../../data/resource";
import { getBodies, getExamSet, getKeys } from "../_lib/db";
import { gradeSet } from "../_lib/grading";
import { subOf } from "../_lib/identity";
import { shareSecret, signShareToken } from "../_lib/share-token";

/** かかった時間（表示用）の上限。1日を超える値は1日にする */
const MAX_DURATION_SEC = 24 * 60 * 60;

export const handler: Schema["submitGuestAttempt"]["functionHandler"] = async (event) => {
  const set = await getExamSet(event.arguments.setId);
  if (!set) throw new Error("セットが見つかりません");
  // ゲストが解けない回は、正解・解説を読む前に断る
  if (!subOf(event.identity) && !isGuestSet(set)) throw new Error(GUEST_LOGIN_REQUIRED_MESSAGE);

  const bodies = await getBodies(set.questionIds);
  const answers = parseAnswers(event.arguments.answers, bodies.map((b) => b.optionCount));
  const keys = await getKeys(set.questionIds);
  const result = gradeSet(set.mode, bodies, keys, answers);

  // かかった時間は表示に使うだけ。数でなければ 0 にし、極端な値は上限までにする
  const sec = event.arguments.durationSec;
  const durationSec = typeof sec === "number" && Number.isFinite(sec) ? Math.min(Math.max(0, sec), MAX_DURATION_SEC) : 0;

  const now = new Date();
  // 結果の数値（採点したこの Lambda が求めた値）に署名する。期限は1時間
  const shareToken = signShareToken(
    { setId: set.id, mode: result.mode, score: result.score, correctCount: result.correctCount, total: result.total },
    shareSecret(),
    now,
  );

  return {
    setId: set.id,
    title: set.title,
    result,
    bodies,
    keys,
    durationSec,
    submittedAt: now.toISOString(),
    shareToken,
  };
};
