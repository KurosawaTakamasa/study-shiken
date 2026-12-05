/*
  入口のマイページの表示用の文（src/lib/mypage-format.ts）の単体テスト（2026-11-29）。
  合格の目安までの距離の文が、開発者の決めた形（「あと○点」「あと○%」「目安を超えています」と、AWS AI の注記）になることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { AIF_PASS_NOTE, examEntry, examMyPageUrl, formatStudyDate, passView, SC_PASS_NOTE } from "./mypage-format";

describe("passView", () => {
  it("基本情報：得点と合格ライン 600点の差を「あと○点」で出し、注記はない", () => {
    expect(passView("fe", { unit: "点", value: 540, target: 600 })).toEqual({
      valueLabel: "最近の模擬試験の得点",
      valueText: "540点",
      targetText: "合格ライン 600点",
      distanceText: "あと60点",
      reached: false,
      note: null,
    });
  });

  it("AWS AI：正答率と目安 70% の差を「あと○%」で出し、スケールスコアの注記を付ける", () => {
    const v = passView("aif", { unit: "%", value: 62, target: 70 });
    expect(v?.valueLabel).toBe("最近の模擬試験の正答率");
    expect(v?.targetText).toBe("このサイトの目安 70%");
    expect(v?.distanceText).toBe("あと8%");
    expect(v?.note).toBe(AIF_PASS_NOTE);
  });

  it("情報処理安全確保支援士：目安 60% との差を出し、スケールスコアではなく基準点（100点満点で60点）の注記を付ける", () => {
    const v = passView("sc", { unit: "%", value: 52, target: 60 });
    expect(v?.distanceText).toBe("あと8%");
    expect(v?.note).toBe(SC_PASS_NOTE);
  });

  it("目安を上回れば「目安を超えています」、同じなら「目安に届いています」", () => {
    expect(passView("fe", { unit: "点", value: 650, target: 600 })).toMatchObject({ distanceText: "目安を超えています", reached: true });
    expect(passView("aif", { unit: "%", value: 70, target: 70 })).toMatchObject({ distanceText: "目安に届いています", reached: true });
  });

  it("模擬試験をまだ受けていなければ null", () => {
    expect(passView("fe", null)).toBeNull();
  });
});

describe("formatStudyDate", () => {
  it("日本の時刻の日付にする（UTC の 11/28 20:00 は、日本では 11/29 の朝5時）", () => {
    expect(formatStudyDate("2026-11-28T20:00:00.000Z")).toBe("2026年11月29日");
  });
  it("なければ「まだありません」", () => {
    expect(formatStudyDate(null)).toBe("まだありません");
  });
});

describe("examEntry・examMyPageUrl", () => {
  it("試験の ID から名前と、そのサイトのマイページの URL が分かる", () => {
    const fe = examEntry("fe")!;
    expect(fe.name).toBe("基本情報技術者試験 科目B");
    expect(examMyPageUrl(fe)).toBe("https://fe.study-shiken.com/mypage");
    expect(examMyPageUrl(examEntry("aif")!)).toBe("https://aif.study-shiken.com/mypage");
  });
});
