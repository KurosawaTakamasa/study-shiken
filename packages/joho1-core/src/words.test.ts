/*
  用語のデータ（words/area1.ts〜area4.ts）の単体テスト。
  データを足したときの書き間違い（slug の重なり・意味に用語が入っている・ない論点・出典がない など）を見つけます。
*/
import { describe, expect, it } from "vitest";

import { findTopic } from "./topics";
import { checkWords, findWord, relatedWords, WORDS, wordArea, wordsForTopic, wordsForTopics } from "./words";

describe("用語のデータ", () => {
  it("形の決まりを守っている（エラーが0件）", () => {
    expect(checkWords(WORDS, (id) => findTopic(id) !== undefined)).toEqual([]);
  });
  it("約150語ある（まず約150語。2026-11-29 開発者の依頼）", () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(140);
  });
  it("4つの分野のどれにも用語がある", () => {
    for (const a of [1, 2, 3, 4]) expect(WORDS.some((w) => wordArea(w) === a)).toBe(true);
  });
  it("主な論点の重要度の順に並んでいる（いちばん重要な論点 P01 の用語が先頭）", () => {
    expect(WORDS[0].topics[0]).toBe("P01");
  });
  it("意味の長さが短い定義の範囲（4択の選択肢として読める長さ）", () => {
    const long = WORDS.filter((w) => w.meaning.length > 110).map((w) => w.slug);
    expect(long).toEqual([]);
  });
});

describe("探す・関係する用語", () => {
  it("slug で探せる。ないものは undefined", () => {
    const first = WORDS[0];
    expect(findWord(first.slug)).toBe(first);
    expect(findWord("no-such-word")).toBeUndefined();
  });
  it("論点の用語（主な論点だけ／どこかに入っているもの）", () => {
    const main = wordsForTopic("P01", true);
    expect(main.length).toBeGreaterThan(0);
    expect(main.every((w) => w.topics[0] === "P01")).toBe(true);
    expect(wordsForTopic("P01").length).toBeGreaterThanOrEqual(main.length);
  });
  it("いくつかの論点の用語を、重ならずに上限まで", () => {
    const list = wordsForTopics(["P01", "P01", "A02"], 5);
    expect(list.length).toBeLessThanOrEqual(5);
    expect(new Set(list).size).toBe(list.length);
  });
  it("関係する用語は、まちがえやすい用語が先で、自分は入らない", () => {
    const withConf = WORDS.find((w) => w.confusables.length > 0)!;
    const rel = relatedWords(withConf.slug);
    expect(rel[0].slug).toBe(withConf.confusables[0]);
    expect(rel.some((w) => w.slug === withConf.slug)).toBe(false);
  });
});
