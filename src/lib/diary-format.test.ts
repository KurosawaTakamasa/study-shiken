/*
  学習日記の画面で使う、日付・月の書き方と計算（diary-format.ts）の単体テストです。
  とくに、年をまたぐ月の移動（1月の前・12月の次）を確かめます。
*/
import { describe, expect, it } from "vitest";

import { addMonths, jaDateLabel, jaMonthLabel, minutesLabel } from "./diary-format";

describe("jaDateLabel", () => {
  it("月と日の前の 0 を付けず、曜日を添える", () => {
    expect(jaDateLabel("2026-11-21")).toBe("11月21日（土）");
    expect(jaDateLabel("2026-03-05")).toBe("3月5日（木）");
  });
});

describe("jaMonthLabel", () => {
  it("「2026年11月」の形にする", () => {
    expect(jaMonthLabel("2026-11")).toBe("2026年11月");
    expect(jaMonthLabel("2027-01")).toBe("2027年1月");
  });
});

describe("addMonths", () => {
  it("同じ年の中で前後に動かせる", () => {
    expect(addMonths("2026-11", -1)).toBe("2026-10");
    expect(addMonths("2026-11", 1)).toBe("2026-12");
  });

  it("年をまたげる", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2026-11", -13)).toBe("2025-10");
  });
});

describe("minutesLabel", () => {
  it("60分未満は分だけ、それ以上は時間と分", () => {
    expect(minutesLabel(0)).toBe("0分");
    expect(minutesLabel(45)).toBe("45分");
    expect(minutesLabel(60)).toBe("1時間");
    expect(minutesLabel(90)).toBe("1時間30分");
    expect(minutesLabel(1440)).toBe("24時間");
  });
});
