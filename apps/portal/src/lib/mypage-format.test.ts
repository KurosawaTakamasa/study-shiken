/*
  入口のマイページの表示用の文（src/lib/mypage-format.ts）の単体テスト（2026-11-29）。
  合格の目安までの距離の文が、開発者の決めた形（「あと○点」「あと○%」「目安を超えています」と、試験ごとの注記）になることを確かめます。
  2026-12-06（docs/spec/20-glossary-badge-gauge.md の H-1・H-4）：最近の模擬試験3回の平均と幅・「参考（1回分）」・
  試験ごとに正しい注記（SAA は 720点・基本情報は IRT）・言ってはいけない言葉を使わないことも確かめます。
  2026-12-05 の組み直しで足した関数（最近解いた順・短い日付・バーの長さ・まだ解いていない試験）も確かめます。
*/
import { describe, expect, it } from "vitest";

import type { PortalExamOverview } from "../../../fe/shared/portal-overview";

import {
  awsPassNote,
  examEntry,
  examLook,
  examMyPageUrl,
  formatRecentDay,
  FE_PASS_NOTE,
  formatStudyDate,
  guestOnlyExams,
  isRecordedExam,
  notStartedExams,
  passProgress,
  PASS_NOT_OFFICIAL,
  passView,
  SC_PASS_NOTE,
  sortByRecent,
} from "./mypage-format";

describe("passView", () => {
  /** 新しい API の形（最近の模擬試験の平均。2026-12-06 H-4） */
  const recent = (value: number, target: number, unit: "点" | "%", count: number, min: number, max: number, scaledPassScore?: number) =>
    ({ unit, value, target, basis: "recent-mocks", mockCount: count, min, max, ...(scaledPassScore ? { scaledPassScore } : {}) }) as const;

  it("3回の平均：見出し・平均・幅・目安・距離を、計画書 20 の 5章の形で出す", () => {
    expect(passView("aif", recent(64, 70, "%", 3, 58, 70, 700))).toEqual({
      heading: "合格ラインまでの目安（このサイトでの目安）",
      valueLabel: "最近の模擬試験3回の平均",
      valueText: "64%",
      rangeText: "（58〜70%）",
      targetText: "このサイトの目安 70%",
      distanceText: "あと6%",
      summaryText: "最近3回の平均 64%・あと6%",
      provisional: false,
      reached: false,
      note: `${PASS_NOT_OFFICIAL}${awsPassNote(700)}`,
    });
  });

  it("1回だけなら「参考（1回分）」と添え、幅は出さない", () => {
    const v = passView("clf", recent(64, 70, "%", 1, 64, 64, 700));
    expect(v?.valueLabel).toBe("参考（1回分）：最近の模擬試験");
    expect(v?.rangeText).toBeNull();
    expect(v?.provisional).toBe(true);
    expect(v?.summaryText).toBe("64%（参考・1回分）・あと6%");
  });

  it("前の版の API（basis などがない＝いちばん新しい1回の値）も、1回分として扱う", () => {
    const v = passView("aif", { unit: "%", value: 62, target: 70 });
    expect(v?.provisional).toBe(true);
    expect(v?.distanceText).toBe("あと8%");
    // 本番の合格スコアが届かないときは、数字を出さない文（まちがった数字を出さないため）
    expect(v?.note).toBe(`${PASS_NOT_OFFICIAL}${awsPassNote(undefined)}`);
    expect(v?.note).not.toMatch(/\d{3}点/);
  });

  it("H-1：SAA の注記は 1,000点中 720点。CLF・AWS AI・AIB は 700点（試験ごとに正しい数字）", () => {
    expect(passView("saa", recent(60, 72, "%", 2, 55, 65, 720))?.note).toContain("1,000点中 720点の換算スコア");
    expect(passView("saa", recent(60, 72, "%", 2, 55, 65, 720))?.note).not.toContain("700");
    for (const exam of ["clf", "aif", "aib"] as const) {
      expect(passView(exam, recent(60, 70, "%", 2, 55, 65, 700))?.note).toContain("1,000点中 700点の換算スコア");
    }
  });

  it("H-1：基本情報は、結果の画面と同じ IRT の注記を出す（得点の単位は点）", () => {
    const v = passView("fe", recent(540, 600, "点", 3, 450, 600));
    expect(v?.note).toBe(`${PASS_NOT_OFFICIAL}${FE_PASS_NOTE}`);
    expect(v?.note).toContain("IRT");
    expect(v?.distanceText).toBe("あと60点");
    expect(v?.rangeText).toBe("（450〜600点）");
  });

  it("情報処理安全確保支援士：換算スコアではなく基準点（100点満点で60点）の注記", () => {
    const v = passView("sc", recent(52, 60, "%", 2, 48, 56));
    expect(v?.distanceText).toBe("あと8%");
    expect(v?.note).toBe(`${PASS_NOT_OFFICIAL}${SC_PASS_NOTE}`);
  });

  it("どの試験でも、いつも注記があり、「合格率」「合格できます」「推定」は使わない", () => {
    for (const exam of ["fe", "sc", "clf", "aif", "saa", "aib"] as const) {
      const v = passView(exam, recent(70, 70, "%", 3, 60, 80, 700));
      expect(v?.note.startsWith(PASS_NOT_OFFICIAL)).toBe(true);
      const all = Object.values(v ?? {}).join(" ");
      for (const word of ["合格率", "合格できます", "推定"]) expect(all, exam).not.toContain(word);
    }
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
    expect(examMyPageUrl(fe)).toBe("https://study-shiken.com/fe/mypage");
    expect(examMyPageUrl(examEntry("aif")!)).toBe("https://study-shiken.com/aif/mypage");
    // G検定は記録の "gk" から一覧の "g-kentei" を探せる（見つからないと、ホームに空のます目ができていた。2026-12-13）
    const gk = examEntry("gk")!;
    expect(examMyPageUrl(gk)).toBe("https://study-shiken.com/gkentei/mypage");
    expect(examLook(gk)).toEqual({ mark: "GK", color: "var(--color-exam-gk)", exam: "gk" });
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
  it("記録が残る試験だけを「まだ解いていない試験」にし、共通テストと中小企業診断士は「登録なしで使う試験」に分ける", () => {
    expect(isRecordedExam("fe")).toBe(true);
    expect(isRecordedExam("joho1")).toBe(false);
    const rest = notStartedExams([ov("fe", null), ov("aif", null)]).map((e) => e.id);
    // G検定は入口の一覧では "g-kentei"（記録では "gk"。2026-12-13 に公開）。Python 3 実践試験は "pyj"（2026-12-15 に公開）
    // AWS デベロッパー アソシエイト（dva）は 2026-12-21 に公開し、SAA の後ろに並ぶ
    expect(rest).toEqual(["sc", "clf", "saa", "dva", "aib", "g-kentei", "pyj"]);
    expect(guestOnlyExams().map((e) => e.id)).toEqual(["joho1", "bio", "sme"]);
  });
});
