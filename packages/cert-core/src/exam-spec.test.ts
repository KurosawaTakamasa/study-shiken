/*
  試験の設定（exam-spec.ts）の単体テスト。
  設定の値が、計画書（docs/spec/13-aws-clf-saa.md）と公式の試験ガイドで確かめた値のとおりかを確かめます。
*/
import { describe, expect, it } from "vitest";

import { CLF, checkExamSpec, domainName, EXAM_SPECS, getExamSpec, parseDomain, parseExamId, SAA } from "./exam-spec";

describe("試験の設定", () => {
  it("CLF・SAA の設定に、おかしなところがない（配点の合計 100%・分野の番号・難易度の割合）", () => {
    expect(checkExamSpec(CLF)).toEqual([]);
    expect(checkExamSpec(SAA)).toEqual([]);
  });

  it("CLF：4分野 24/30/34/12%、65問・90分、模擬試験は3回まで、目安 70%、難易度 60:40", () => {
    expect(CLF.domains.map((d) => d.weight)).toEqual([24, 30, 34, 12]);
    expect(CLF.domains[3].name).toBe("請求、料金、サポート");
    expect(CLF.mock).toEqual({ total: 65, minutes: 90, maxSets: 3 });
    expect(CLF.practice.total).toBe(10);
    expect(CLF.passRate).toBe(70);
    expect(CLF.levelMix).toEqual({ basic: 60, advanced: 40 });
  });

  it("SAA：4分野 30/26/24/20%、65問・130分、模擬試験は3回まで、目安 72%、難易度 35:65", () => {
    expect(SAA.domains.map((d) => d.weight)).toEqual([30, 26, 24, 20]);
    expect(SAA.domains[1].name).toBe("レジリエントなアーキテクチャの設計");
    expect(SAA.mock).toEqual({ total: 65, minutes: 130, maxSets: 3 });
    expect(SAA.passRate).toBe(72);
    expect(SAA.levelMix).toEqual({ basic: 35, advanced: 65 });
  });

  it("ゲストは模擬試験・各分野の練習とも第1回だけ、複数選択は2つまで", () => {
    for (const spec of Object.values(EXAM_SPECS)) {
      expect(spec.guestSetLimit).toEqual({ mock: 1, practice: 1 });
      expect(spec.maxAnswerCount).toBe(2);
    }
  });

  it("設定の誤りを見つける（配点の合計・番号の飛び・難易度の割合）", () => {
    const broken = { ...CLF, domains: [{ id: 1, name: "x", weight: 50 }, { id: 3, name: "y", weight: 40 }], levelMix: { basic: 50, advanced: 40 } };
    const errors = checkExamSpec(broken);
    expect(errors.some((e) => e.includes("配点の合計が 90%"))).toBe(true);
    expect(errors.some((e) => e.includes("2 番めが 3"))).toBe(true);
    expect(errors.some((e) => e.includes("難易度の割合の合計が 90%"))).toBe(true);
  });
});

describe("届いた値の読み取り", () => {
  it("試験の ID は clf と saa だけを受け付ける（aif・大文字・ほかの型は断る）", () => {
    expect(parseExamId("clf")).toBe("clf");
    expect(parseExamId("saa")).toBe("saa");
    for (const v of ["aif", "CLF", "", null, undefined, 1, ["clf"]]) expect(parseExamId(v)).toBeNull();
    expect(getExamSpec("saa")).toBe(SAA);
  });

  it("分野は、その試験にある番号だけ（1〜4）", () => {
    expect(parseDomain(CLF, 1)).toBe(1);
    expect(parseDomain(CLF, "4")).toBe(4);
    for (const v of [0, 5, "", " ", "x", null, 1.5, [1]]) expect(parseDomain(CLF, v)).toBeNull();
  });

  it("分野の名前（知らない番号は「分野◯」）", () => {
    expect(domainName(SAA, 1)).toBe("セキュアなアーキテクチャの設計");
    expect(domainName(SAA, 9)).toBe("分野9");
  });
});
