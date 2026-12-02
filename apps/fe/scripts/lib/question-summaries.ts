/*
  ================================================================
  問題の分類の一覧（question-summaries.generated.json）を作る・書き出す
  ================================================================
  問題本文から、分野（category）・細かい分野（subCategory）・難易度（difficulty）の3つだけを取り出して、
  「問題ID → 分類」の形の1つのファイルにまとめます。画面（src/lib/sets.ts）が import で取り込み、
  セットの開始画面・一覧の「分野と難易度」の表を作るのに使います。

  ■ なぜ1つのファイルにまとめるのか（Cloudflare 移行の CF-8。2026-12-02）
    画面のサーバーは Cloudflare Workers で動いていて、Workers にはディスク（ファイルを置いておく場所）がありません。
    動いている最中に content/questions/body/ を fs で読むと「ファイルがない」で失敗します。
    import で取り込んだ JSON は、ビルドのときにプログラムの中に入るので、どこで動いても読めます。
    3つの項目だけにしたのは、本文の全部（約1.5MB）を取り込んで Worker のプログラムを大きくしないためです。

  使う所：scripts/build-question-summaries.ts（npm run content:build-summaries）と scripts/build-sets.ts。
  ファイルと問題本文がずれていないかは、scripts/lib/question-summaries.test.ts で確かめます。
*/

import type { QuestionBody } from "../../shared/types/question";
import type { QuestionSummariesFile } from "../../shared/types/set-schema";

import { QUESTION_SUMMARIES_FILE, writeJson } from "./content-files";

/**
 * 問題本文の配列から、分類の一覧を作る（ファイルは読み書きしない、純粋な関数）。
 * 問題ID の順に並べるので、同じ問題からは、いつも同じ中身のファイルになります（差分が見やすい）。
 *
 * @param bodies 問題本文
 * @returns 問題ID → 分類
 */
export function toQuestionSummaries(bodies: readonly QuestionBody[]): QuestionSummariesFile {
  const sorted = [...bodies].sort((a, b) => a.id.localeCompare(b.id));
  return Object.fromEntries(
    sorted.map((b) => [b.id, { category: b.category, subCategory: b.subCategory, difficulty: b.difficulty }]),
  );
}

/**
 * 分類の一覧を作って、content/sets/question-summaries.generated.json に書き出す。
 *
 * @param bodies 問題本文
 * @returns 書き出した問題の数
 */
export function writeQuestionSummaries(bodies: readonly QuestionBody[]): number {
  const summaries = toQuestionSummaries(bodies);
  writeJson(QUESTION_SUMMARIES_FILE, summaries);
  return Object.keys(summaries).length;
}
