/*
  用語のデータ（terms.ts と data/terms/ch1〜6.json）の単体テスト。
  データの形の確認（checkTerms）がエラー0件であることと、探す関数・関係する用語の決め方を確かめます。
*/
import { describe, expect, it } from "vitest";

import { checkTerms, fieldOfLec, findTerm, findTermByName, relatedTerms, TERMS, termsOfField, type Term } from "./terms";

describe("用語のデータ", () => {
  it("形の確認でエラーがない", () => {
    expect(checkTerms(TERMS)).toEqual([]);
  });

  it("約200語あり、6つの章のどれにも20語以上ある", () => {
    expect(TERMS.length).toBeGreaterThanOrEqual(190);
    for (const f of [1, 2, 3, 4, 5, 6]) expect(termsOfField(f).length).toBeGreaterThanOrEqual(20);
  });

  it("章の番号は、レクチャーの番号の頭の数字と同じ", () => {
    for (const t of TERMS) expect(t.field).toBe(fieldOfLec(t.lec));
  });
});

/** テスト用の小さな用語の並び */
const base = { reading: "よみ", aliases: [] as string[], lec: "1-4", examples: [], related: [] as string[], sources: [{ file: "1-4_x.pptx", slides: [4] }], field: 1 as const };
const sample: Term[] = [
  { ...base, slug: "a", term: "同化", meaning: "簡単な物質から複雑な物質をつくる反応のこと。", confusables: [{ term: "異化", note: "向きが逆" }] },
  { ...base, slug: "b", term: "異化", aliases: ["分解の代謝"], meaning: "複雑な物質を簡単な物質に分解する反応のこと。", confusables: [] },
  { ...base, slug: "c", term: "ATP", meaning: "ATPを含む、生命活動のエネルギーの受け渡しの物質。", confusables: [], related: ["同化"] },
];

describe("探す関数", () => {
  it("slug・名前・別名で探せる。ないものは null", () => {
    expect(findTerm("a", sample)?.term).toBe("同化");
    expect(findTerm("zzz", sample)).toBeNull();
    expect(findTermByName("異化", sample)?.slug).toBe("b");
    expect(findTermByName("分解の代謝", sample)?.slug).toBe("b");
    expect(findTermByName("ない用語", sample)).toBeNull();
    expect(fieldOfLec("3-5")).toBe(3);
    expect(fieldOfLec("x")).toBeNull();
  });

  it("関係する用語は、related → まちがえやすい用語 → 同じレクチャーの順で、自分を含まない", () => {
    expect(relatedTerms(sample[0], 6, sample).map((t) => t.slug)).toEqual(["b", "c"]);
    expect(relatedTerms(sample[2], 6, sample).map((t) => t.slug)).toEqual(["a", "b"]);
  });

  it("meaning に用語そのものが入っていると、形の確認で見つかる", () => {
    const errors = checkTerms(sample);
    expect(errors.some((e) => e.includes("ATP") && e.includes("meaning"))).toBe(true);
    expect(errors.filter((e) => !e.includes("ATP"))).toEqual([]);
  });
});
