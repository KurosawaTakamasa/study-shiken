/*
  ================================================================
  セットのファイル（content/sets/sets.json）の形のルール（zod のスキーマ）
  ================================================================
  sets.json は scripts/build-sets.ts が作るファイルで、画面（src/lib/sets.ts）・
  DB への投入（scripts/seed.ts）・形式チェック（scripts/content-check.ts）が読みます。
  読み込んだ JSON をそのまま信じず、このスキーマで形を確かめてから使います
  （question-schema.ts と同じ考え方。手で書き換えて形が崩れても、すぐ気づけるように）。
*/

import { z } from "zod";

import type { BuiltSet } from "../set-builder";
import { ALGORITHM_SUB_CATEGORIES, CATEGORIES, SECURITY_SUB_CATEGORIES, type QuestionBody } from "./question";

/** セット1つ分 */
export const builtSetSchema: z.ZodType<BuiltSet> = z.strictObject({
  id: z.string().regex(/^(mock|practice)-\d{2}$/), // 例："mock-01"、"practice-12"
  mode: z.enum(["mock", "practice"]),
  number: z.number().int().positive(),
  title: z.string().min(1),
  minutes: z.number().int().positive().nullable(),
  questionIds: z.array(z.string()).min(1),
  isFree: z.boolean(),
});

/** sets.json 全体。generatedFrom は「何問のプールから作ったか」の記録（見直しのときの目安） */
export const setsFileSchema = z.strictObject({
  generatedFrom: z.strictObject({ algorithm: z.number().int(), security: z.number().int() }),
  sets: z.array(builtSetSchema),
});

export type SetsFile = z.infer<typeof setsFileSchema>;

/*
  ================================================================
  問題の分類の一覧（content/sets/question-summaries.generated.json）の形（Cloudflare 移行の CF-8。2026-12-02）
  ================================================================
  セットの開始画面・一覧に出す「分野と難易度」の表は、問題本文の category・subCategory・difficulty だけで作れます。
  以前は、画面のサーバーが動いている最中に content/questions/body/ のファイルを1問ずつ読んでいましたが、
  Cloudflare Workers にはディスクがないので読めません。そこで、この3つだけを1つのファイルにまとめて
  （scripts/build-question-summaries.ts）、プログラムに import で取り込みます。
  問題本文の全部（約1.5MB）ではなく3つの項目だけにしたのは、Worker のプログラムを大きくしないためです。
  正解・解説は入れません（ブラウザに先に送ってはいけないデータを、画面の Worker に持ち込まないため）。
*/

/** 1問分の分類。キーは問題ID（例："alg-0001"） */
export const questionSummarySchema: z.ZodType<Pick<QuestionBody, "category" | "subCategory" | "difficulty">> =
  z.strictObject({
    category: z.enum(CATEGORIES),
    subCategory: z.enum([...ALGORITHM_SUB_CATEGORIES, ...SECURITY_SUB_CATEGORIES]),
    difficulty: z.literal([1, 2, 3]),
  });

/** ファイル全体（問題ID → 分類） */
export const questionSummariesFileSchema = z.record(z.string(), questionSummarySchema);

export type QuestionSummariesFile = z.infer<typeof questionSummariesFileSchema>;
