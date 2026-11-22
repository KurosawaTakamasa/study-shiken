/*
  ================================================================
  Lambda submitDailyQuestion：今日のおすすめ問題の、ゲストの採点（M11。保存しない）
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー
    （ログインしている人は、ふだんは submitSingle で採点して記録を残します。この API を呼んでも
      かまいませんが、記録は残りません）
  受け取るもの：問題ID、選んだ答え（「ア」〜「コ」）
  返すもの：submitSingle と同じ形（正解したか、選んだ答え、正解、正解・解説。overcame はいつも false）

  ■ なぜ「今日の問題か」を確かめるのか（セキュリティ）
    問題IDを画面から受け取るので、確かめずに採点すると、ゲストが問題IDを書き換えて呼ぶだけで、
    ログインしないと解けない回（模擬試験 第4回など）の正解・解説を1問ずつ聞き出せてしまいます。
    そこで、サーバーで「今日（または昨日）の範囲の問題」を求め直し、それ以外の問題は、
    正解・解説を読む前に断ります（CLAUDE.md の「絶対に守るルール」1・2）。
    昨日の問題も受け付けるのは、日本の 0 時をまたいで解いた人の解答を断らないためです。
    範囲の問題は、ゲストがもともと模擬試験 第1〜3回で解説まで見られる問題なので、見せてよい問題です
    （2026-11-22 開発者の決定：ゲストにも解説を見せる）。

  ■ 保存しないもの
    ゲストはだれか分からないので、解答の記録・連続学習日数は保存しません（書き込みの権限もありません）。
*/

import { parseAnswers } from "../../../shared/answers";
import { acceptedPoolQuestionIds, DAILY_NOT_ACCEPTED_MESSAGE } from "../../../shared/daily-question";
import { addDays, jstDate } from "../../../shared/date";
import type { Schema } from "../../data/resource";
import { loadDailyPool } from "../_lib/daily-pool";
import { getBodies, getKeys } from "../_lib/db";

export const handler: Schema["submitDailyQuestion"]["functionHandler"] = async (event) => {
  const { questionId, chosen: rawChosen } = event.arguments;

  // 1. 今日（または昨日）のおすすめ問題か。違えば、正解・解説を読む前に断る
  const today = jstDate(new Date());
  const accepted = acceptedPoolQuestionIds(await loadDailyPool(), today, addDays(today, -1));
  if (!accepted.has(questionId)) throw new Error(DAILY_NOT_ACCEPTED_MESSAGE);

  // 2. 選んだ答えが、その問題の選択肢の範囲か
  const [body] = await getBodies([questionId]);
  const [chosen] = parseAnswers([rawChosen], [body.optionCount]);
  if (chosen === null) throw new Error("答えを選んでください");

  // 3. ここまで確かめてから、正解・解説を読んで採点する
  const [key] = await getKeys([questionId]);
  return { questionId, correct: chosen === key.answer, chosen, answer: key.answer, key, overcame: false };
};
