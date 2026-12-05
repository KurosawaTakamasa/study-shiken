/*
  入口のマイページの表示用の文（src/lib/mypage-format.ts）の単体テスト（2026-11-29）。
  合格の目安までの距離の文が、開発者の決めた形（「あと○点」「あと○%」「目安を超えています」と、AWS AI の注記）になることを確かめます。
  2026-12-05 の組み直しで足した関数（最近解いた順・短い日付・バーの長さ・まだ解いていない試験）も確かめます。
*/
import { describe, expect, it } from "vitest";

import type { PortalExamOverview } from "../../../fe/shared/portal-overview";

import {
  AIF_PASS_NOTE,
  examEntry,
  examMyPageUrl,
  formatRecentDay,
  formatStudyDate,
  guestOnlyExams,
  isRecordedExam,
  notStartedExams,
  passProgress,
  passView,
  SC_PASS_NOTE,
  sortByRecent,
} from "./mypage-format";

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

/** テスト用の試験の状況を作る（決めたいところだけ渡す） */
function ov(exam: PortalExamOverview["exam"], lastStudiedAt: string | null): PortalExamOverview {
  return { exam, answeredCount: 1, attemptCount: 0, lastStudiedAt, recentRate: null, pass: null, weak: null, next: [] };
}

describe("sortByRecent", () => {
  it("最近解いた順に並べ、日時のない試験は後ろ。元の配列は変えない", () => {
    const input = [ov("fe", "2026-11-01T00:00:00Z"), ov("sc", null), ov("aif", "2026-12-04T00:00:00Z")];
    expect(sortByRecent(input).map((e) => e.exam)).toEqual(["aif", "fe", "sc"]);
    expect(input.map((e) => e.exam)).toEqual(["fe", "sc", "aif"]);
  });
});

describe("formatRecentDay", () => {
  // 日本の時刻で 2026-12-05 の朝10時
  const now = new Date("2026-12-05T01:00:00Z");
  it("今日・きのう・6日前まで「○日前」・それより前は「○月○日」", () => {
    expect(formatRecentDay("2026-12-04T16:00:00Z", now)).toBe("今日"); // 日本では 12/5 の午前1時
    expect(formatRecentDay("2026-12-04T10:00:00Z", now)).toBe("きのう");
    expect(formatRecentDay("2026-11-29T10:00:00Z", now)).toBe("6日前");
    expect(formatRecentDay("2026-11-28T10:00:00Z", now)).toBe("11月28日");
  });
  it("年が違えば年も付ける。なければ「まだありません」", () => {
    expect(formatRecentDay("2025-11-28T10:00:00Z", now)).toBe("2025年11月28日");
    expect(formatRecentDay(null, now)).toBe("まだありません");
  });
});

describe("passProgress", () => {
  it("目安に対する割合（0〜100）。届いていれば 100、模擬試験がなければ null", () => {
    expect(passProgress({ unit: "点", value: 300, target: 600 })).toBe(50);
    expect(passProgress({ unit: "%", value: 80, target: 70 })).toBe(100);
    expect(passProgress(null)).toBeNull();
  });
});

describe("isRecordedExam・notStartedExams・guestOnlyExams", () => {
  it("記録が残る試験だけを「まだ解いていない試験」にし、共通テストは「登録なしで使う試験」に分ける", () => {
    expect(isRecordedExam("fe")).toBe(true);
    expect(isRecordedExam("joho1")).toBe(false);
    const rest = notStartedExams([ov("fe", null), ov("aif", null)]).map((e) => e.id);
    expect(rest).toEqual(["sc", "clf", "saa", "aib"]);
    expect(guestOnlyExams().map((e) => e.id)).toEqual(["joho1", "bio"]);
  });
});
