/*
  ================================================================
  Lambda submitSingle：1問ずつモード・解き直しの採点（ログインした人）
  ================================================================
  だれが呼べるか：ログインしている人
  受け取るもの：問題ID、選んだ答え（「ア」〜「コ」）
  返すもの：正解したか、選んだ答え、正解・解説、「克服済み」にしたか

  ■ 問題IDを画面から受け取ってよい理由
    セットの採点（submitAttempt）では、問題IDの一覧を画面から受け取りません。受け取ると、
    権利のない問題の正解を聞き出せてしまうためです（02-data-model.md 2-4）。
    1問ずつモードでは、プールのすべての問題が対象です（2026-11-16 に有料プランをやめ、すべて無料にした）。
    どの問題の解説を見てもよいので、問題IDを受け取っても問題ありません。
    ただし、正解・解説を返すのは「その問題に答えたあと」だけです（先に正解を送らない。CLAUDE.md の「絶対に守るルール」1）。

  ■ 保存するもの
    - 解答の記録（AnswerHistory）を1行。mode は "single"、受験（attemptId）はなし
    - 正解したら、その問題の「まちがえたまま克服していない」記録を、すべて overcome = true にする
      （「間違えた問題の解き直し」の対象から外れる。03-features.md 3章）
    - 連続学習日数（UserStats）を更新する（M11。_lib/streak.ts。失敗しても採点の結果は返す）
*/

import { randomUUID } from "node:crypto";

import { parseAnswers } from "../../../shared/answers";
import { rowsToOvercome } from "../../../shared/single-mode";
import type { Schema } from "../../data/resource";
import { getBodies, getKeys, listHistory, markOvercome, putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const { questionId, chosen: rawChosen } = event.arguments;

  // 問題がなければ getBodies がエラーにする。選んだ答えは、その問題の選択肢の範囲かを確かめる
  const [body] = await getBodies([questionId]);
  const [chosen] = parseAnswers([rawChosen], [body.optionCount]);
  if (chosen === null) throw new Error("答えを選んでください");

  // ここまで確かめてから、正解・解説を読む
  const [key] = await getKeys([questionId]);
  const correct = chosen === key.answer;
  const nowDate = new Date();
  const now = nowDate.toISOString();

  await putModelItem(tableName("TABLE_ANSWER_HISTORY"), "AnswerHistory", {
    id: randomUUID(),
    userId: sub,
    questionId,
    mode: "single",
    chosen,
    correct,
    answeredAt: now,
    overcome: false,
  });

  // 正解したら、この問題のまちがいの記録を「克服済み」にする
  let overcame = false;
  if (correct) {
    const ids = rowsToOvercome(await listHistory(sub), questionId);
    await markOvercome(ids, sub);
    overcame = ids.length > 0;
  }

  // 今日学習したことを記録する（連続学習日数。解答の記録を保存したあとに行う）
  await recordStudyDaySafely(sub, nowDate);

  return { questionId, correct, chosen, answer: key.answer, key, overcame };
};
