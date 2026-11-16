/*
  ================================================================
  /q/[questionId] の採点（Server Action）
  ================================================================
  "use server" をファイルの先頭に書くと、このファイルの関数は「Server Action」（サーバー側で動く関数）になります。
  ブラウザ側の部品からは、ふつうの関数のように呼べますが、中身はサーバーで動き、結果だけがブラウザに返ります。

  ■ なぜサーバーで採点するのか（CLAUDE.md「絶対に守るルール」1）
    正解・解説をページと一緒にブラウザへ送ると、解く前に、開発者ツールで答えが見えてしまいます。
    そこで、ページには本文だけを送り、解答を受け取ってから、サーバーで正誤を決めて、正解・解説を返します。
    正解・解説を読む関数（src/lib/sns-keys.ts）は、このファイルからだけ使います。

  ■ 届いた値を信じない
    Server Action は、URL を知っていればだれでも、どんな値でも送れます（画面を通さずに呼べる）。
    そのため、問題ID と解答が決まった形であることを、ここで必ず確かめます。
    確かめないと、問題プールの ID を送って、模擬試験・練習の問題の正解を、解かずに引き出されるおそれがあります
    （配信専用の問題の正解・解説は、もともと無料で公開してよいものです）。
*/
"use server";

import { getPublicSnsBody } from "@/lib/sns-questions";
import { getSnsKey } from "@/lib/sns-keys";
import { CHOICES, type Choice, type QuestionKey } from "@/types/question";

/**
 * 採点の結果。
 *   ok: true  … 採点できた。correct が正誤、questionKey が正解・解説
 *   ok: false … 問題がない、または送られた値の形が違う
 */
export type SnsGradeResult = { ok: true; correct: boolean; questionKey: QuestionKey } | { ok: false };

/**
 * 配信専用の問題を1問、採点する。
 *
 * @param questionId 問題ID（例："sns-0001"）
 * @param choice 選んだ答え（"ア" など）
 * @returns 正誤と、正解・解説
 */
export async function gradeSnsAnswer(questionId: string, choice: string): Promise<SnsGradeResult> {
  // 型の上では string でも、実際には何が届くか分からないので、文字列であることから確かめる
  if (typeof questionId !== "string" || typeof choice !== "string") return { ok: false };

  // 公開してよい配信専用の問題だけ（問題プールの ID や、確認前の問題は、ここで見つからない）
  const body = getPublicSnsBody(questionId);
  if (!body) return { ok: false };

  // 解答は、その問題の選択肢の範囲（ア〜）のどれかであること
  const options: readonly Choice[] = CHOICES.slice(0, body.optionCount);
  if (!options.includes(choice as Choice)) return { ok: false };

  const questionKey = getSnsKey(body.id);
  if (!questionKey) return { ok: false };

  return { ok: true, correct: questionKey.answer === choice, questionKey };
}
