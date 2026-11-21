/*
  single-guide.ts（1問ずつモードのページの下に出す説明）のテスト。
  型（Record）で「書き忘れ」は防げますが、「空の文」や「記事が1本もつかない分野」は型では防げないので、ここで確かめます。
*/
import { describe, expect, it } from "vitest";

import { pickArticlesForSubCategory } from "./articles";
import { DIFFICULTY_GUIDE, SUB_CATEGORY_GUIDE } from "./single-guide";
import {
  CATEGORIES,
  DIFFICULTIES,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
  type SubCategory,
} from "../../shared/types/question";

const SUB_CATEGORIES = Object.keys(SUB_CATEGORY_LABELS) as SubCategory[];

describe("SUB_CATEGORY_GUIDE", () => {
  it("18 の細かい分野すべてに、説明の文がある", () => {
    expect(SUB_CATEGORIES).toHaveLength(18);
    for (const sub of SUB_CATEGORIES) {
      const text = SUB_CATEGORY_GUIDE[sub];
      expect(text.trim().length, sub).toBeGreaterThan(20);
      // 1〜2文にとどめる（長すぎると、スマホで説明の一覧が読みにくくなる）
      expect(text.length, sub).toBeLessThanOrEqual(120);
    }
  });

  it("ページに並べる分野（SUB_CATEGORIES_BY_CATEGORY）には、どれも解説記事が1本つく", () => {
    // SingleGuide.tsx は、分野ごとに pickArticlesForSubCategory(sub, category, 1) で記事を選ぶ。
    // 記事のない分野ができると「解説記事：」の行が消えるので、ここで気づけるようにする
    for (const category of CATEGORIES) {
      for (const sub of SUB_CATEGORIES_BY_CATEGORY[category]) {
        expect(pickArticlesForSubCategory(sub, category, 1), sub).toHaveLength(1);
      }
    }
  });
});

describe("DIFFICULTY_GUIDE", () => {
  it("3つの難易度すべてに説明がある", () => {
    for (const d of DIFFICULTIES) expect(DIFFICULTY_GUIDE[d].trim().length).toBeGreaterThan(20);
  });
});
