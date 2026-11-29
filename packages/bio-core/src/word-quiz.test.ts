/*
  用語の4択クイズ（word-quiz.ts）の単体テスト。
  乱数は seededRandom（決まった並びの乱数）を渡して、毎回同じ結果で確かめます。
*/
import { describe, expect, it } from "vitest";

import { TERMS } from "./terms";
import { buildQuizItem, pickDistractors, seededRandom, shuffle, type QuizTerm } from "./word-quiz";

const q = (slug: string, field: number, lec: string, confusables: string[] = []): QuizTerm => ({ slug, term: `用語${slug}`, meaning: `意味${slug}`, field, lec, confusables });

const pool: QuizTerm[] = [
  q("target", 1, "1-4", ["conf"]),
  q("conf", 1, "1-5"),
  q("same-lec", 1, "1-4"),
  q("same-ch", 1, "1-2"),
  q("other1", 3, "3-1"),
  q("other2", 5, "5-1"),
];

describe("pickDistractors（誤答の選び方）", () => {
  it("まちがえやすい用語 → 同じレクチャー → 同じ章 の順に選ぶ", () => {
    for (let seed = 1; seed < 20; seed++) {
      const got = pickDistractors(pool[0], pool, 3, seededRandom(seed)).map((t) => t.slug);
      expect(got).toEqual(["conf", "same-lec", "same-ch"]);
    }
  });

  it("答えそのもの・同じ文の用語は選ばず、足りなければほかの章から選ぶ", () => {
    const small = [pool[0], { ...pool[1], meaning: pool[0].meaning }, pool[4], pool[5]];
    const got = pickDistractors(small[0], small, 3, seededRandom(3)).map((t) => t.slug);
    expect(got.sort()).toEqual(["other1", "other2"]);
  });
});

describe("buildQuizItem（クイズ1問）", () => {
  it("意味 → 用語：問いは意味、選択肢は用語で4つ、正解の位置は答えの用語", () => {
    const item = buildQuizItem(pool[0], pool, "meaning-to-term", seededRandom(7));
    expect(item.prompt).toBe("意味target");
    expect(item.choices).toHaveLength(4);
    expect(item.choices[item.answer]).toEqual({ slug: "target", text: "用語target" });
    expect(new Set(item.choices.map((c) => c.slug)).size).toBe(4);
  });

  it("用語 → 意味：問いは用語、選択肢は意味", () => {
    const item = buildQuizItem(pool[0], pool, "term-to-meaning", seededRandom(7));
    expect(item.prompt).toBe("用語target");
    expect(item.choices[item.answer].text).toBe("意味target");
  });

  it("正解の位置は、乱数によって散らばる", () => {
    const positions = new Set(Array.from({ length: 40 }, (_, s) => buildQuizItem(pool[0], pool, "meaning-to-term", seededRandom(s)).answer));
    expect(positions.size).toBe(4);
  });

  it("本物の用語のデータのどれでも、選択肢が4つで重ならない", () => {
    const all: QuizTerm[] = TERMS.map((t) => ({ slug: t.slug, term: t.term, meaning: t.meaning, field: t.field, lec: t.lec, confusables: [] }));
    const rand = seededRandom(11);
    for (const t of all) {
      const item = buildQuizItem(t, all, "term-to-meaning", rand);
      expect(item.choices).toHaveLength(4);
      expect(new Set(item.choices.map((c) => c.text)).size).toBe(4);
    }
  });
});

describe("shuffle", () => {
  it("元の並びを変えず、同じ要素をならべ替える", () => {
    const a = [1, 2, 3, 4, 5];
    const b = shuffle(a, seededRandom(1));
    expect(a).toEqual([1, 2, 3, 4, 5]);
    expect([...b].sort()).toEqual(a);
  });
});
