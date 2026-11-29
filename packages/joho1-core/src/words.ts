/*
  ================================================================
  用語のデータをまとめて、探す・並べるための関数（単語を覚える機能）
  ================================================================
  用語のデータは、指導要領の分野ごとのファイル（src/words/area1.ts〜area4.ts）に分けて書いています
  （1つのファイルが長くなりすぎないように）。ここで1つの並び WORDS にまとめ、画面（apps/joho1 の /words など）から使います。
  型と出典の説明は src/word-types.ts。

  ■ 並びの決まり
    WORDS は「主な論点（topics の先頭）の重要度の順」です（src/topics.ts の TOPICS の並び）。
    はじめて覚える人が、よく出る論点の用語から順に覚えられるようにするためです。
    同じ論点の中は、データのファイルに書いた順（覚える順）のままにします。
*/

import { findTopic, TOPICS, type AreaId } from "./topics";
import type { Word } from "./word-types";
import { WORDS_AREA1 } from "./words/area1";
import { WORDS_AREA2 } from "./words/area2";
import { WORDS_AREA3 } from "./words/area3";
import { WORDS_AREA4 } from "./words/area4";

export type { Word, WordSource } from "./word-types";
export { WORDS_CHECKED } from "./word-types";

/** 論点の ID → 重要度の順の番号（0 から。並べるときに使う） */
const TOPIC_ORDER = new Map(TOPICS.map((t, i) => [t.id, i]));

/**
 * 用語の主な論点の、重要度の順の番号を返す（論点がないときは最後にする）。
 *
 * @param w 用語
 * @returns 番号（小さいほど重要）
 */
function topicOrder(w: Word): number {
  return TOPIC_ORDER.get(w.topics[0] ?? "") ?? Number.MAX_SAFE_INTEGER;
}

/**
 * すべての用語（主な論点の重要度の順）。
 * sort は「安定」（同じ値どうしは元の順のまま）なので、同じ論点の中はデータのファイルの順になります。
 */
export const WORDS: readonly Word[] = [...WORDS_AREA1, ...WORDS_AREA2, ...WORDS_AREA3, ...WORDS_AREA4].sort(
  (a, b) => topicOrder(a) - topicOrder(b),
);

/** slug → 用語（探すのを速くするため、最初に1回だけ作る） */
const WORD_MAP = new Map(WORDS.map((w) => [w.slug, w]));

/**
 * 用語を slug で探す。
 *
 * @param slug 用語の URL の名前
 * @returns 用語。ないときは undefined
 */
export function findWord(slug: string): Word | undefined {
  return WORD_MAP.get(slug);
}

/**
 * 用語の分野（主な論点の分野）を返す。
 *
 * @param w 用語
 * @returns 分野の番号（1〜4）。論点が一覧にないときは null
 */
export function wordArea(w: Word): AreaId | null {
  return findTopic(w.topics[0] ?? "")?.area ?? null;
}

/**
 * ある論点の用語を返す。
 *
 * @param topicId 論点の ID（"P01" など）
 * @param mainOnly true なら主な論点（topics の先頭）がその論点のものだけ。false なら topics のどこかに入っているもの
 * @returns 用語の並び（WORDS の順）
 */
export function wordsForTopic(topicId: string, mainOnly = false): Word[] {
  return WORDS.filter((w) => (mainOnly ? w.topics[0] === topicId : w.topics.includes(topicId)));
}

/**
 * いくつかの論点のどれかに関係する用語を返す（問題の解説から「関係する用語」へリンクするときに使う）。
 *
 * @param topicIds 論点の ID の並び（問題の body の topics）
 * @param limit 返す数の上限
 * @returns 用語の並び。先に書いた論点の用語ほど前に出る
 */
export function wordsForTopics(topicIds: readonly string[], limit = 8): Word[] {
  const out: Word[] = [];
  for (const id of topicIds) {
    for (const w of wordsForTopic(id)) {
      if (!out.includes(w)) out.push(w);
    }
  }
  return out.slice(0, limit);
}

/**
 * 用語のページに出す「関係する用語」を返す。
 * まちがえやすい用語（confusables）を先に、次に同じ主な論点の用語、次に論点が1つでも重なる用語の順にします。
 * まちがえやすい用語を並べて読むと、違いがはっきりして覚えやすいためです。
 *
 * @param slug 用語の slug
 * @param limit 返す数の上限
 * @returns 用語の並び（その用語自身は入らない）
 */
export function relatedWords(slug: string, limit = 6): Word[] {
  const w = findWord(slug);
  if (!w) return [];
  const out: Word[] = [];
  const push = (x: Word | undefined) => {
    if (x && x.slug !== slug && !out.includes(x)) out.push(x);
  };
  w.confusables.forEach((s) => push(findWord(s)));
  wordsForTopic(w.topics[0] ?? "", true).forEach(push);
  WORDS.filter((x) => x.topics.some((t) => w.topics.includes(t))).forEach(push);
  return out.slice(0, limit);
}

/**
 * 用語の形を確かめる（単体テスト words.test.ts から使う。データを足したときの書き間違いを見つけるため）。
 *
 * @param words 確かめる用語の並び
 * @param topicExists 論点の ID があるかを返す関数
 * @returns 見つかった問題の文の並び（問題がなければ空）
 */
export function checkWords(words: readonly Word[], topicExists: (id: string) => boolean): string[] {
  const errors: string[] = [];
  const slugs = new Set<string>();
  for (const w of words) {
    const at = `用語 ${w.slug}（${w.term}）`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(w.slug)) errors.push(`${at}：slug は英小文字・数字・ハイフンだけにする`);
    if (slugs.has(w.slug)) errors.push(`${at}：slug が重なっている`);
    slugs.add(w.slug);
    if (!w.term.trim() || !w.reading.trim() || !w.meaning.trim() || !w.example.trim()) errors.push(`${at}：用語・読み・意味・例のどれかが空`);
    // 意味の中に用語があると、「意味から用語を選ぶ」4択で答えが見えてしまう
    if (w.meaning.includes(w.term)) errors.push(`${at}：意味の中に用語そのものが入っている`);
    if (w.topics.length === 0) errors.push(`${at}：論点がない`);
    for (const t of w.topics) if (!topicExists(t)) errors.push(`${at}：論点 ${t} が一覧にない`);
    if (w.sources.length === 0) errors.push(`${at}：出典がない`);
    for (const s of w.sources) {
      if (!s.url.startsWith("https://")) errors.push(`${at}：出典の URL が https で始まらない`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s.checked)) errors.push(`${at}：出典の確認日の形が違う`);
    }
    if (w.confusables.includes(w.slug)) errors.push(`${at}：まちがえやすい用語に自分が入っている`);
  }
  for (const w of words) {
    for (const c of w.confusables) if (!slugs.has(c)) errors.push(`用語 ${w.slug}：まちがえやすい用語 ${c} がない`);
  }
  return errors;
}
