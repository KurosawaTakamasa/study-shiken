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
