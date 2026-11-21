/*
  single-guide.ts（1問ずつモードのページの下に出す説明）のテスト。
  型（Record）で「書き忘れ」は防げますが、「空の文」や「一覧にない記事の名前」は型では防げないので、ここで確かめます。
*/
import { describe, expect, it } from "vitest";

import { getArticle } from "./articles";
import { DIFFICULTY_GUIDE, SUB_CATEGORY_GUIDE } from "./single-guide";
import { DIFFICULTIES, SUB_CATEGORY_LABELS, type SubCategory } from "../../shared/types/question";

const SUB_CATEGORIES = Object.keys(SUB_CATEGORY_LABELS) as SubCategory[];

describe("SUB_CATEGORY_GUIDE", () => {
  it("18 の細かい分野すべてに、説明の文がある", () => {
    expect(SUB_CATEGORIES).toHaveLength(18);
    for (const sub of SUB_CATEGORIES) {
      const text = SUB_CATEGORY_GUIDE[sub].text;
      expect(text.trim().length, sub).toBeGreaterThan(20);
      // 1〜2文にとどめる（長すぎると、スマホで説明の一覧が読みにくくなる）
      expect(text.length, sub).toBeLessThanOrEqual(120);
    }
  });

  it("関係する記事の名前は、すべて記事の一覧（ARTICLES）にある", () => {
    for (const sub of SUB_CATEGORIES) {
      const slug = SUB_CATEGORY_GUIDE[sub].articleSlug;
      if (slug) expect(() => getArticle(slug), sub).not.toThrow();
    }
  });

  it("セキュリティの6分野は、すべてセキュリティの記事につながる", () => {
    for (const sub of ["management", "threat", "auth", "crypto", "network", "incident"] as const) {
      expect(SUB_CATEGORY_GUIDE[sub].articleSlug, sub).toBe("kamoku-b-security");
    }
  });
});

describe("DIFFICULTY_GUIDE", () => {
  it("3つの難易度すべてに説明がある", () => {
    for (const d of DIFFICULTIES) expect(DIFFICULTY_GUIDE[d].trim().length).toBeGreaterThan(20);
  });
});
