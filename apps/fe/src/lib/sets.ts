/*
  ================================================================
  セット（1回分の問題の組）を読み込む関数
  ================================================================
  M3 から、セットは問題プールから組んだ「模擬試験」と「練習」です。
  中身は scripts/build-sets.ts が作った content/sets/sets.json にあり、
  DB の ExamSet にも同じものが入っています（scripts/seed.ts）。

  画面はこのファイル（sets.json）から一覧や開始画面を作り、DB は Lambda が出題や採点に使います。
  どちらも同じ sets.json から作るので、画面とサーバーで、セットの中身が食い違うことはありません。
  sets.json の isFree（無料のセットか）は、有料プランがあったころの値です。2026-11-16 からはすべて無料なので、使っていません。

  サーバー側でだけ使います（"server-only"）。

  ■ ファイルを fs で読まずに、import で取り込む理由（Cloudflare 移行の CF-8。2026-12-02）
    画面のサーバーは Cloudflare Workers で動いていて、Workers にはディスク（ファイルを置いておく場所）がありません。
    以前は fs の readFileSync で sets.json と問題本文（content/questions/body/）を読んでいましたが、
    動いている最中（結果の画面・マイページなど、開かれたときに作るページ）に読もうとすると「ファイルがない」で失敗します。
    import で取り込んだ JSON は、ビルドのときにプログラムの中に入るので、どこで動いても同じように読めます。
    問題本文は、セットの「分野と難易度」の表に使う3つの項目だけをまとめたファイル
    （content/sets/question-summaries.generated.json。scripts/build-question-summaries.ts が作る）を取り込みます。
*/
import "server-only";

import questionSummariesJson from "../../content/sets/question-summaries.generated.json";
import setsJson from "../../content/sets/sets.json";
import type { ExamMode } from "../../shared/grading";
import type { SetRef } from "../../shared/next-set";
import type { BuiltSet } from "../../shared/set-builder";
import { questionSummariesFileSchema, setsFileSchema } from "../../shared/types/set-schema";
import type { Category } from "../../shared/types/question";
import { summarizeSet, type SetSummary, type SummaryInput } from "./set-summary";

/** 画面で使うセットの情報（sets.json の1件と同じ形） */
export type ExamSetInfo = BuiltSet;

/** モードごとの一覧ページの見出しと説明 */
export const MODE_PAGES: Record<ExamMode, { title: string; href: string; description: string }> = {
  mock: {
    title: "模擬試験",
    href: "/mock",
    description: "本番と同じ20問（アルゴリズム16問・セキュリティ4問）・100分で解きます。1000点満点で採点します。",
  },
  practice: {
    title: "練習",
    href: "/practice",
    description: "5問（アルゴリズム4問・セキュリティ1問）の短い練習です。時間の制限はありません。",
  },
};

/*
  取り込んだ JSON の形を確かめるのは、このファイルが最初に読み込まれたときの1回だけにします（モジュールの一番外）。
  セットの中身は利用者によって変わらないので、毎回確かめ直す必要がないためです。
  Next.js の Cache Components でも、このように一番外で作った値は「いつも同じ値」として扱われます。
  JSON は、zod のスキーマ（setsFileSchema・questionSummariesFileSchema）で形を確かめてから使います
  （手で書き換えて形が崩れても、すぐ気づけるように）。
*/
const ALL_SETS: ExamSetInfo[] = setsFileSchema.parse(setsJson).sets;
const QUESTION_SUMMARIES: Record<string, SummaryInput> = questionSummariesFileSchema.parse(questionSummariesJson);

/**
 * 問題1問の分類（分野・細かい分野・難易度）を返す。
 *
 * @param id 問題ID（例：alg-0001）
 * @returns 分類。一覧にない問題なら undefined
 */
function getQuestionSummary(id: string): SummaryInput | undefined {
  // Object.hasOwn で確かめるのは、"constructor" のような、どのオブジェクトにもある名前を「ある」と取り違えないため
  return Object.hasOwn(QUESTION_SUMMARIES, id) ? QUESTION_SUMMARIES[id] : undefined;
}

/** すべてのセットを返す（模擬試験 → 練習、それぞれ第1回から） */
export function getAllSets(): ExamSetInfo[] {
  return ALL_SETS;
}

/**
 * あるモードのセットだけを返す。
 *
 * @param mode "mock"（模擬試験）か "practice"（練習）
 */
export function getSetsByMode(mode: ExamMode): ExamSetInfo[] {
  return ALL_SETS.filter((s) => s.mode === mode);
}

/**
 * すべてのセットの ID・モード・番号・名前だけを返す（結果画面の「次の回を解く」に使う。2026-11-26）。
 * sets.json はサーバー側でしか読めないので、結果のページ（サーバー部品）がこれを呼んで、ブラウザ側の部品に渡します。
 * 問題の ID などは含めません（ブラウザに要らないものは送らないため）。
 */
export function setRefs(): SetRef[] {
  return ALL_SETS.map((s) => ({ id: s.id, mode: s.mode, number: s.number, title: s.title }));
}

/**
 * セットを1つ返す。
 *
 * @param setId セットのID。画面の URL から来た値なので、信じずに一覧と照らし合わせる
 * @returns セットの情報。なければ undefined
 */
export function getSet(setId: string): ExamSetInfo | undefined {
  return ALL_SETS.find((s) => s.id === setId);
}

/**
 * セットの構成（分野ごとの問題数）を数える。開始画面の「アルゴリズム○問・セキュリティ○問」に使う。
 * 問題の分類の一覧（question-summaries.generated.json）の分野（category）だけを見るので、正解・解説は使わない。
 *
 * @param set セット
 * @returns 分野ごとの問題数。例：{ algorithm: 16, security: 4 }
 */
export function countByCategory(set: ExamSetInfo): Record<Category, number> {
  const counts: Record<Category, number> = { algorithm: 0, security: 0 };
  for (const id of set.questionIds) {
    const summary = getQuestionSummary(id);
    if (summary) counts[summary.category] += 1;
  }
  return counts;
}

/**
 * セットの内訳（細かい分野ごと・難易度ごとの問題数）を数える。開始画面の「分野と難易度」の表と説明文に使う。
 * countByCategory と同じく問題の分類の一覧だけを使い、正解・解説は使いません。
 * 数える処理そのものは src/lib/set-summary.ts の summarizeSet（ファイルを読まない純粋な関数）に任せます。
 *
 * @param set セット
 * @returns セットの内訳
 */
export function getSetSummary(set: ExamSetInfo): SetSummary {
  /*
    flatMap ＝ 1件ごとに配列を返し、それをつなげて1つの配列にする関数です。
    分類が見つからない問題（ふつうは起きない）は空の配列 [] を返して、数に入れないようにしています。
  */
  const summaries = set.questionIds.flatMap((id) => {
    const summary = getQuestionSummary(id);
    return summary ? [summary] : [];
  });
  return summarizeSet(summaries);
}

/**
 * 標準の試験時間を、画面に出す文字にする。
 *
 * @param minutes 分。null なら制限なし
 * @returns 例："100分"、"制限なし"
 */
export function minutesLabel(minutes: number | null): string {
  return minutes === null ? "制限なし" : `${minutes}分`;
}
