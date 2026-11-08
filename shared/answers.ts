/*
  ================================================================
  画面から送られてきた「解答」「見直しチェック」の形を確かめる
  ================================================================
  解答は、画面のボタンからだけでなく、だれでも直接 API に送れます。
  そのため、サーバー（Lambda・Server Action）は、受け取った値を信じずに、
  次のことを確かめてから使います。

    - 配列であること、長さが問題数と同じであること
    - 中身が「ア」〜「コ」か null（未解答）であること
    - 選んだ記号が、その問題の選択肢の範囲にあること（4択の問題で「オ」は不可）

  AppSync（Amplify Data の API）から届く JSON は、文字列のこともあれば、
  すでに読み込まれた配列のこともあるので、どちらも受け付けます。
*/

import { z } from "zod";

import { CHOICES, type Choice } from "./types/question";

const answersSchema = z.array(z.enum(CHOICES).nullable());
const flagsSchema = z.array(z.boolean());

/** JSON の文字列なら読み込み、そうでなければそのまま返す。読めない文字列は undefined */
function fromJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/**
 * 解答の形を確かめる。
 *
 * @param value 送られてきた解答（配列、または配列の JSON 文字列）
 * @param optionCounts 問題ごとの選択肢の数（出題順）。長さが問題数になる
 * @returns 確かめた解答
 * @throws 形が正しくなければエラー（呼び出し側で「不正な入力」として断る）
 */
export function parseAnswers(value: unknown, optionCounts: number[]): (Choice | null)[] {
  const parsed = answersSchema.safeParse(fromJson(value));
  if (!parsed.success || parsed.data.length !== optionCounts.length) {
    throw new Error("解答の形が正しくありません");
  }
  parsed.data.forEach((c, i) => {
    if (c !== null && CHOICES.indexOf(c) >= optionCounts[i]) {
      throw new Error(`問${i + 1} の解答が選択肢の範囲の外です`);
    }
  });
  return parsed.data;
}

/**
 * 見直しチェックの形を確かめる。
 *
 * @param value 送られてきた見直しチェック（配列、または配列の JSON 文字列）
 * @param count 問題数
 * @returns 確かめた見直しチェック
 * @throws 形が正しくなければエラー
 */
export function parseFlags(value: unknown, count: number): boolean[] {
  const parsed = flagsSchema.safeParse(fromJson(value));
  if (!parsed.success || parsed.data.length !== count) {
    throw new Error("見直しチェックの形が正しくありません");
  }
  return parsed.data;
}
