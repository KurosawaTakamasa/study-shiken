/*
  ================================================================
  SNS の配信専用の問題（content/sns/key/）の正解・解説
  ================================================================
  正解・解説は、解く前にブラウザへ送ってはいけないデータです（CLAUDE.md「絶対に守るルール」1）。
  このファイルを使ってよいのは、公開の問題ページの採点（src/app/q/[questionId]/actions.ts の Server Action）だけです。

  import "server-only" があるので、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まります。
  うっかり画面の部品から読み込んで、正解がブラウザに届くプログラムに入ってしまうのを防ぐためです。

  fs で読まずに import で読み込む理由と、問題を足すときの手順は、shared/sns-bodies.ts と同じです。
*/
import "server-only";

import sns0001 from "../../content/sns/key/sns-0001.json";
import sns0002 from "../../content/sns/key/sns-0002.json";
import sns0003 from "../../content/sns/key/sns-0003.json";
import sns0004 from "../../content/sns/key/sns-0004.json";
import sns0005 from "../../content/sns/key/sns-0005.json";
import sns0006 from "../../content/sns/key/sns-0006.json";
import sns0007 from "../../content/sns/key/sns-0007.json";
import sns0008 from "../../content/sns/key/sns-0008.json";

import { snsQuestionKeySchema } from "../../shared/types/question-schema";
import type { QuestionKey } from "@/types/question";

/** 読み込んだファイルの中身（まだ形を確かめていないので unknown） */
const SNS_KEY_FILES: unknown[] = [sns0001, sns0002, sns0003, sns0004, sns0005, sns0006, sns0007, sns0008];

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
