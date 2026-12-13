/*
  試験ごとの受験日（exam-dates.ts）の単体テスト（2026-12-14）。
*/

import { describe, expect, it } from "vitest";

import { countdownText, daysUntil, formatExamDate, upcomingExamDates } from "./exam-dates";

describe("daysUntil・countdownText", () => {
  it("今日は 0・「今日」、明日は「あした」、その先は「あと○日」", () => {
    expect(daysUntil("2026-12-14", "2026-12-14")).toBe(0);
    expect(countdownText("2026-12-14", "2026-12-14")).toBe("今日");
    expect(countdownText("2026-12-15", "2026-12-14")).toBe("あした");
    expect(countdownText("2027-01-10", "2026-12-14")).toBe("あと27日");
  });

  it("月や年をまたいでも数がずれない（うるう年の 2/29 も数える）", () => {
    expect(daysUntil("2028-03-01", "2028-02-28")).toBe(2);
  });
});

describe("upcomingExamDates", () => {
  it("今日より前の日を外し、近い順に並べる（元の配列は変えない）", () => {
    const src = [
      { exam: "gk" as const, date: "2027-01-10" },
      { exam: "fe" as const, date: "2026-12-01" },
      { exam: "sc" as const, date: "2026-12-20" },
    ];
    expect(upcomingExamDates(src, "2026-12-14").map((e) => e.exam)).toEqual(["sc", "gk"]);
    expect(src[0].exam).toBe("gk");
  });
});

describe("formatExamDate", () => {
  it("同じ年は月日と曜日、違う年は年も付ける", () => {
    expect(formatExamDate("2026-12-20", "2026-12-14")).toBe("12月20日（日）");
    expect(formatExamDate("2027-01-10", "2026-12-14")).toBe("2027年1月10日（日）");
  });
});
