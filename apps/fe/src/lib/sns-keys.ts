/*
  ================================================================
  SNS の配信専用の問題（content/sns/key/）の正解・解説
  ================================================================
  正解・解説は、解く前にブラウザへ送ってはいけないデータです（CLAUDE.md「絶対に守るルール」1）。
  このファイルを使ってよいのは、公開の問題ページの採点（src/app/q/[questionId]/actions.ts の Server Action）と、
  配信が終わった問題の解説を載せる src/lib/sns-explanations.ts（配信の予定で、載せてよいかを確かめてから使う）だけです。

  import "server-only" があるので、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まります。
  うっかり画面の部品から読み込んで、正解がブラウザに届くプログラムに入ってしまうのを防ぐためです。

  fs で読まずに import で読み込む理由と、問題を足すときの手順は、shared/sns-bodies.ts と同じです。
*/
import "server-only";

import keysJson from "../../content/sns/keys.generated.json";

import { snsQuestionKeySchema } from "../../shared/types/question-schema";
import type { QuestionKey } from "@/types/question";

/** 読み込んだファイルの中身（まだ形を確かめていないので unknown）。全部の問題の正解・解説をまとめたファイル */
const SNS_KEY_FILES: unknown[] = keysJson;

/** 正解・解説（スキーマで形を確かめたもの） */
const SNS_KEYS: QuestionKey[] = SNS_KEY_FILES.map((data) => snsQuestionKeySchema.parse(data));

/**
 * 配信専用の問題の正解・解説を1問返す。
 *
 * @param id 問題ID（例："sns-0001"）
 * @returns 正解・解説。その ID の問題がなければ undefined
 */
export function getSnsKey(id: string): QuestionKey | undefined {
  return SNS_KEYS.find((key) => key.id === id);
}
