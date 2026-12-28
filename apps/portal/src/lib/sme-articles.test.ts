/*
  診断士の記事の一覧（sme-articles.ts）と、出題傾向の集計（sme-trend.json）の単体テスト。
  題名・説明が検索結果で切れない長さか、集計が問題の一覧と食い違っていないかを確かめる。
*/
import { smePromoTag } from "@study-shiken/ui/promo/config";
import { describe, expect, it } from "vitest";
import { BODIES } from "../app/sme/articles/[slug]/bodies";
import { SME_ARTICLES } from "./sme-articles";
import { subjects } from "./sme-catalog.json";
import { subjectTrend, TREND_TOTAL } from "./sme-trend";

describe("診断士の記事", () => {
  it("どの記事にも本文があり、題名は24字・説明は120字まで", () => {
    expect(Object.keys(BODIES).sort()).toEqual(SME_ARTICLES.map((a) => a.slug).sort());
    for (const a of SME_ARTICLES) {
      expect(a.title.length, a.slug).toBeLessThanOrEqual(24);
      expect(a.description.length, a.slug).toBeLessThanOrEqual(120);
    }
  });

  it("論点の記事は、7科目に2本以上あり、名前が重ならない", () => {
    expect(new Set(SME_ARTICLES.map((a) => a.slug)).size).toBe(SME_ARTICLES.length);
    for (const s of subjects) {
      expect(SME_ARTICLES.filter((a) => a.subject === s.id).length, s.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("本の紹介：7科目の id が、どれも紹介の枠の話題にある（科目の id が変わったら、話題も直す）", () => {
    for (const s of subjects) expect(smePromoTag(s.id)).toBe(`sme-${s.id}`);
  });
});

describe("過去問の出題傾向", () => {
  it("分野ごとの数の合計が、科目と全体の数に合う", () => {
    let sum = 0;
    for (const s of subjects) {
      const t = subjectTrend(s.id);
      expect(t.fields.reduce((n, f) => n + f.total, 0), s.id).toBe(t.total);
      sum += t.total;
    }
    expect(TREND_TOTAL).toBe(sum);
  });
});
