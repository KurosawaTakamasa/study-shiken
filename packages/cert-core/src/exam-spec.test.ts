/*
  試験の設定（exam-spec.ts）の単体テスト。
  設定の値が、計画書（docs/spec/13-aws-clf-saa.md）と公式の試験ガイドで確かめた値のとおりかを確かめます。
*/
import { describe, expect, it } from "vitest";

import { domainCounts } from "./exam-plan";
import { AIB, CLF, checkExamSpec, domainName, DVA, EXAM_SPECS, getExamSpec, GK, parseDomain, parseExamId, PYJ, questionIdRegex, SAA, SC } from "./exam-spec";
import { LABELS } from "./types";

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

  it("本番の合格スコア（換算スコア）は試験ガイドのとおり CLF 700・SAA 720・AIB 700。SC は換算スコアでないので持たない（2026-12-06 H-1）", () => {
    // SAA だけ 720。以前は「目安の正答率 × 10」で出していて、別の値だと気づきにくかったので、値で確かめる
    expect(CLF.scaledPassScore).toBe(700);
    expect(SAA.scaledPassScore).toBe(720);
    expect(AIB.scaledPassScore).toBe(700);
    expect(SC.scaledPassScore).toBeUndefined();
    for (const spec of [CLF, SAA, AIB]) expect(checkExamSpec(spec)).toEqual([]);
    expect(checkExamSpec({ ...CLF, scaledPassScore: undefined })).toHaveLength(1);
  });

  it("ゲストは模擬試験・各分野の練習とも第1回だけ、複数選択は2つまで（AWS 認定）", () => {
    for (const spec of Object.values(EXAM_SPECS)) expect(spec.guestSetLimit).toEqual({ mock: 1, practice: 1, applied: 1 });
    // AWS 認定の3つは、記号 A〜E・複数選択は2つまで（2026-12-05 に SC を足しても変わらない）
    for (const spec of [CLF, SAA, AIB]) {
      expect(spec.maxAnswerCount).toBe(2);
      expect(spec.labels).toEqual(LABELS);
      expect(spec.contentFormat).toBeUndefined();
      expect(questionIdRegex(spec).test(`${spec.id}-0001`)).toBe(true);
    }
  });

  it("SC（科目A-2）：7分野 22/14/13/8/12/11/20%、25問・35分、模擬試験は4回まで、目安 60%、難易度 40:60、記号 ア〜エ", () => {
    expect(checkExamSpec(SC)).toEqual([]);
    expect(SC.domains.map((d) => d.weight)).toEqual([22, 14, 13, 8, 12, 11, 20]);
    expect(SC.mock).toEqual({ total: 25, minutes: 35, maxSets: 4 });
    expect(SC.practice.total).toBe(10);
    expect(SC.passRate).toBe(60);
    expect(SC.levelMix).toEqual({ basic: 40, advanced: 60 });
    expect(SC.labels).toEqual(["ア", "イ", "ウ", "エ"]);
    expect(SC.maxAnswerCount).toBe(1);
    expect(SC.contentFormat).toBe("sc");
  });

  it("G検定：10分野（公式の大項目の名前）、145問・100分、模擬試験は2回まで、目安 70%、難易度 50:50、記号 A〜D・択一だけ（21-g-kentei.md）", () => {
    expect(checkExamSpec(GK)).toEqual([]);
    expect(GK.domains.map((d) => d.name)).toEqual([
      "人工知能とは",
      "人工知能をめぐる動向",
      "機械学習の概要",
      "ディープラーニングの概要",
      "ディープラーニングの要素技術",
      "ディープラーニングの応用例",
      "AIの社会実装に向けて",
      "AIに必要な数理・統計知識",
      "AIに関する法律と契約",
      "AI倫理・AIガバナンス",
    ]);
    // 公式の割合はないので、このサイトの判断の値（21-g-kentei.md 3-1）。変えたら計画書の表も直す
    expect(GK.domains.map((d) => d.weight)).toEqual([6, 8, 11, 10, 15, 17, 5, 7, 10, 11]);
    expect(GK.mock).toEqual({ total: 145, minutes: 100, maxSets: 2 });
    expect(GK.practice.total).toBe(10);
    expect(GK.passRate).toBe(70);
    expect(GK.levelMix).toEqual({ basic: 50, advanced: 50 });
    expect(GK.labels).toEqual(["A", "B", "C", "D"]);
    expect(GK.maxAnswerCount).toBe(1);
    expect(GK.contentFormat).toBeUndefined();
    // 本番の合格基準は公開されていないので、換算スコアを持たず、その旨の説明を持つ
    expect(GK.scaledPassScore).toBeUndefined();
    expect(GK.passNote).toContain("公開されていません");
    expect(questionIdRegex(GK).test("gk-0001")).toBe(true);
    expect(questionIdRegex(GK).test("gk-1")).toBe(false);
  });

  it("Python 3 実践試験：問題数のある15章、40問・75分、模擬試験は4回まで、合格 70%（公式）、記号 A〜D・択一、コードは python と text（22-python-jissen.md）", () => {
    expect(checkExamSpec(PYJ)).toEqual([]);
    expect(PYJ.domains).toHaveLength(15);
    expect(PYJ.mock).toEqual({ total: 40, minutes: 75, maxSets: 4 });
    expect(PYJ.passRate).toBe(70);
    expect(PYJ.labels).toEqual(["A", "B", "C", "D"]);
    expect(PYJ.maxAnswerCount).toBe(1);
    expect([...PYJ.codeLangs]).toEqual(["python", "text"]);
    expect(PYJ.scaledPassScore).toBeUndefined();
    expect(PYJ.passNote).toContain("70%");
    expect(questionIdRegex(PYJ).test("pyj-0001")).toBe(true);
  });

  it("Python 3 実践試験：模擬試験 40問を分野に割ると、公式の章ごとの問題数とぴったり同じ（weight ＝ 問題数 × 2.5）", () => {
    // 公式の試験のページの表（2026-12-01 から）の、問題数が1問以上の章の数を、章の順に並べたもの
    const official = [1, 2, 7, 3, 2, 4, 2, 5, 2, 2, 2, 2, 3, 2, 1];
    const counts = domainCounts(PYJ, PYJ.mock.total);
    expect(PYJ.domains.map((d) => counts[d.id])).toEqual(official);
  });

  it("DVA：4分野 30/26/22/22%（DVA-C03）、65問・130分、模擬試験は3回まで、目安 72%・合格スコア 720、難易度 35:65、記号 A〜E（25-aws-dva.md）", () => {
    expect(checkExamSpec(DVA)).toEqual([]);
    expect(DVA.code).toBe("DVA-C03");
    expect(DVA.domains.map((d) => d.weight)).toEqual([30, 26, 22, 22]);
    expect(DVA.domains.map((d) => d.name)).toEqual(["AWS のサービスによる開発", "セキュリティ", "テストとデプロイ", "トラブルシューティングと最適化"]);
    expect(DVA.mock).toEqual({ total: 65, minutes: 130, maxSets: 3 });
    expect(DVA.passRate).toBe(72);
    expect(DVA.scaledPassScore).toBe(720);
    expect(DVA.levelMix).toEqual({ basic: 35, advanced: 65 });
    expect(DVA.labels).toEqual(LABELS);
    expect(DVA.maxAnswerCount).toBe(2);
    expect(questionIdRegex(DVA).test("dva-0001")).toBe(true);
    // 模擬試験 65問の分野ごとの数（最大剰余法）：30% → 19.5、26% → 16.9、22% → 14.3 ×2 → 20・17・14・14
    const counts = domainCounts(DVA, DVA.mock.total);
    expect(DVA.domains.map((d) => counts[d.id])).toEqual([20, 17, 14, 14]);
    expect(parseExamId("dva")).toBe("dva");
    expect(getExamSpec("dva")).toBe(DVA);
  });

  it("合格点の説明（passNote）も合格スコアもない設定は誤り。passNote があれば合格スコアはなくてよい", () => {
    expect(checkExamSpec({ ...GK, passNote: undefined })).toHaveLength(1);
    expect(checkExamSpec({ ...GK, scaledPassScore: 50 })).toHaveLength(1);
  });

  it("SC の問題の ID：自作 sc-a2-0001・過去問 sc-r07a-01 を受け付け、科目B・形の違うものは断る", () => {
    const re = questionIdRegex(SC);
    for (const ok of ["sc-a2-0001", "sc-a2-0305", "sc-r07a-01", "sc-h31h-25"]) expect(re.test(ok)).toBe(true);
    for (const ng of ["sc-0001", "sc-b-0001", "sc-a2-001", "clf-0001", "sc-r07a-1"]) expect(re.test(ng)).toBe(false);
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
  it("試験の ID は clf・saa・aib・sc・gk だけを受け付ける（aif・大文字・ほかの型は断る）", () => {
    expect(parseExamId("clf")).toBe("clf");
    expect(parseExamId("gk")).toBe("gk");
    expect(parseExamId("GK")).toBeNull();
    expect(parseExamId("saa")).toBe("saa");
    expect(parseExamId("sc")).toBe("sc");
    expect(parseExamId("SC")).toBeNull();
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
