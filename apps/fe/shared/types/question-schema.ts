/*
  ================================================================
  問題データの「実行時のチェック」のルール（zod のスキーマ）
  ================================================================
  question.ts の型は、ビルド時（プログラムを動かす前）にしか働きません。
  JSON ファイルから読み込んだデータは、ビルド時には中身が分からないので、
  「本当に型どおりの形をしているか」を実行時に確かめる必要があります。

  zod とは：
    「データの形のルール（スキーマ）」を書いておくと、
    schema.safeParse(データ) でそのルールに合っているかを調べてくれるライブラリです。
    合っていなければ「どの項目が、なぜ違うか」を教えてくれます。

  型とスキーマを二重に書く理由と、ずれを防ぐしかけ：
    型は読みやすさのために question.ts に手で書いています。
    スキーマの変数に「z.ZodType<QuestionBody>」のように型を付けているので、
    スキーマが型とずれると、ビルド時に TypeScript がエラーで教えてくれます。

  strictObject を使う理由：
    ふつうの object は、知らない項目（例：つづりを間違えた "choiceNote"）があっても
    黙って無視します。strictObject はそれもエラーにするので、書き間違いに気づけます。
*/

import { z } from "zod";
import {
  ALGORITHM_SUB_CATEGORIES,
  CATEGORIES,
  CHOICES,
  QUESTION_STATUSES,
  SECURITY_SUB_CATEGORIES,
  type Block,
  type ExplBlock,
  type QuestionBody,
  type QuestionKey,
} from "./question";

// ----------------------------------------------------------------
// 部品（ブロック）
// ----------------------------------------------------------------

const textBlockSchema = z.strictObject({
  t: z.enum(["lead", "p", "label", "setsumon", "code", "cap", "note", "h"]),
  text: z.string(),
});

const tableBlockSchema = z.strictObject({
  t: z.literal("table"),
  head: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  center: z.array(z.number().int().min(0)).optional(),
  caption: z.string().optional(),
});

const boxBlockSchema = z.strictObject({
  t: z.literal("box"),
  lines: z.array(z.string()),
  caption: z.string().optional(),
});

const svgBlockSchema = z.strictObject({
  t: z.literal("svg"),
  svg: z.string().startsWith("<svg"),
  alt: z.string().min(1), // 読み上げ用の図の説明（必須。2026-11-29）
  caption: z.string().optional(),
});

const ulBlockSchema = z.strictObject({
  t: z.literal("ul"),
  items: z.array(z.string()),
});

const listBlockSchema = z.strictObject({
  t: z.literal("list"),
  items: z.array(z.string()).min(2),
});

const gridBlockSchema = z.strictObject({
  t: z.literal("grid"),
  items: z.array(z.string()).min(2),
  cols: z.number().int().min(1).optional(),
});

const choicesBlockSchema = z.strictObject({
  t: z.literal("choices"),
  head: z.array(z.string()).min(1),
  rows: z.array(z.array(z.string())).min(2),
  center: z.array(z.number().int().min(0)).optional(),
});

/*
  discriminatedUnion("t", [...]) は、「t の値を見て、どのスキーマで調べるかを決める」書き方です。
  ふつうの union（いずれかに合えばよい）よりも、エラーの説明が分かりやすくなります。
*/

/** 問題文の部品のスキーマ */
export const blockSchema: z.ZodType<Block> = z.discriminatedUnion("t", [
  textBlockSchema,
  tableBlockSchema,
  boxBlockSchema,
  svgBlockSchema,
  listBlockSchema,
  gridBlockSchema,
  choicesBlockSchema,
]);

/** 解説の部品のスキーマ */
export const explBlockSchema: z.ZodType<ExplBlock> = z.discriminatedUnion("t", [
  textBlockSchema,
  tableBlockSchema,
  svgBlockSchema,
  ulBlockSchema,
]);

// ----------------------------------------------------------------
// 1問分のデータ
// ----------------------------------------------------------------

/** 問題IDの形：alg-0001 や sec-0001（英小文字3文字、ハイフン、数字4桁） */
export const QUESTION_ID_PATTERN = /^(alg|sec)-\d{4}$/;

/**
 * SNS の配信専用の問題の ID の形：sns-0001（M1.5。docs/spec/05-operations.md 6章）。
 * 問題プール（alg-・sec-）とは別の形にしてあります。公開の問題ページ `/q/[問題ID]` は、この形の ID だけを
 * 受け付けるので、ID を順に試しても、有料の問題プールの問題は見られません。
 */
export const SNS_QUESTION_ID_PATTERN = /^sns-\d{4}$/;

const choiceSchema = z.enum(CHOICES);

/**
 * 問題本文のスキーマを作る。
 * 問題プール用と SNS の配信専用とで、違うのは ID の形だけなので、ID の形を受け取ってスキーマを作る関数にしています
 * （同じ内容を2回書くと、片方だけ直してずれるおそれがあるため）。
 *
 * @param idPattern 問題ID の形（正規表現）
 */
function bodySchemaFor(idPattern: RegExp): z.ZodType<QuestionBody> {
  return z.strictObject({
    id: z.string().regex(idPattern),
    source: z.enum(["legacy", "original"]),
    category: z.enum(CATEGORIES),
    subCategory: z.enum([...ALGORITHM_SUB_CATEGORIES, ...SECURITY_SUB_CATEGORIES]),
    difficulty: z.literal([1, 2, 3]),
    theme: z.string().min(1),
    blocks: z.array(blockSchema).min(1),
    optionCount: z.number().int().min(2).max(CHOICES.length),
    status: z.enum(QUESTION_STATUSES),
  });
}

/** 正解・解説のスキーマを作る（bodySchemaFor と同じ理由で、ID の形だけを受け取る） */
function keySchemaFor(idPattern: RegExp): z.ZodType<QuestionKey> {
  return z.strictObject({
    id: z.string().regex(idPattern),
    answer: choiceSchema,
    aim: z.string().min(1),
    expl: z.array(explBlockSchema).min(1),
    choiceNotes: z.array(z.tuple([choiceSchema, z.string().min(1)])).min(2),
    traceTable: z
      .strictObject({
        caption: z.string(),
        head: z.array(z.string()).min(1),
        rows: z.array(z.array(z.string())).min(1),
      })
      .optional(),
  });
}

/** 問題本文（content/questions/body/<問題ID>.json）のスキーマ */
export const questionBodySchema = bodySchemaFor(QUESTION_ID_PATTERN);

/** 正解・解説（content/questions/key/<問題ID>.json）のスキーマ */
export const questionKeySchema = keySchemaFor(QUESTION_ID_PATTERN);

/** SNS の配信専用の問題の本文（content/sns/body/<問題ID>.json）のスキーマ */
export const snsQuestionBodySchema = bodySchemaFor(SNS_QUESTION_ID_PATTERN);

/** SNS の配信専用の問題の正解・解説（content/sns/key/<問題ID>.json）のスキーマ */
export const snsQuestionKeySchema = keySchemaFor(SNS_QUESTION_ID_PATTERN);
