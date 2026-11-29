/*
  ================================================================
  用語の覚え具合を、端末の中（localStorage）に残すときの形
  ================================================================
  用語のカード・4択で「覚えた／まだ」と答えた記録は、利用者のブラウザの中（localStorage）だけに残します。
  情報Ⅰのアプリはログインなしで公開していて、サーバーには記録を残さない決まりだからです（docs/spec/12-joho1.md 0章）。
  localStorage の説明は src/lib/guest-records.ts の先頭にあります。

  ■ 残すもの（これだけ）
    用語の slug ごとに、段階・次に出す日・答えた回数・まちがえた回数・最後に答えた日（packages/joho1-core/src/word-review.ts の WordProgress）。
    名前などの個人情報は残しません。

  このファイルは、ブラウザに触れない「純粋な関数」だけです（単体テスト word-progress.test.ts）。
  localStorage を読み書きするのは src/lib/use-word-progress.ts です。
*/

import { isIsoDate, MAX_LEVEL, type WordProgress } from "@study-shiken/joho1-core/word-review";

/** localStorage のキー（中身の形を変えたら v2 にする。前の形のデータを読み違えないように） */
export const WORD_PROGRESS_KEY = "joho1.word-progress.v1";

/** 用語の slug → 覚え具合 */
export type ProgressMap = Record<string, WordProgress>;

/** 0 以上の整数かどうか */
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/**
 * localStorage から読んだ文字を、覚え具合の表にする。形の違うもの（古い形・書き換えられたもの）は捨てる。
 *
 * localStorage の中身は、開発者ツールでだれでも書き換えられます。画面と復習の順番にしか使いませんが、
 * 形が違うと画面が壊れるので、1件ずつ形を確かめます。
 *
 * @param raw localStorage の文字（なければ null）
 * @param knownSlugs 今ある用語の slug（なくなった用語の記録を捨てるため。省くと捨てない）
 * @returns 覚え具合の表
 */
export function parseProgress(raw: string | null, knownSlugs?: ReadonlySet<string>): ProgressMap {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  const out: ProgressMap = {};
  for (const [slug, v] of Object.entries(data as Record<string, unknown>)) {
    if (knownSlugs && !knownSlugs.has(slug)) continue;
    if (typeof v !== "object" || v === null) continue;
    const p = v as Record<string, unknown>;
    if (!isCount(p.level) || p.level > MAX_LEVEL) continue;
    if (!isIsoDate(p.due) || !isIsoDate(p.last) || !isCount(p.seen) || !isCount(p.lapses)) continue;
    out[slug] = { level: p.level, due: p.due, seen: p.seen, lapses: p.lapses, last: p.last };
  }
  return out;
}

/**
 * 覚え具合の表に、1つの用語の新しい覚え具合を入れる。
 *
 * @param map 今の表（書き換えない）
 * @param slug 用語の slug
 * @param p 新しい覚え具合
 * @returns 入れたあとの新しい表
 */
export function setProgress(map: ProgressMap, slug: string, p: WordProgress): ProgressMap {
  return { ...map, [slug]: p };
}
