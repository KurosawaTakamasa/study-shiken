/*
  shared/streak.ts（連続学習日数）の単体テスト。

  仕様（03-features.md 6章）で「テスト必須」とされている場合を確かめます。
    - 日付の境目（日本の 0 時 ＝ UTC の 15 時）
    - 同じ日に複数回解いた場合
    - 1日空いた場合
  あわせて、初めて解いた場合・最長記録・表示用の値（displayStreak）も確かめます。
*/
import { describe, expect, it } from "vitest";

import { jstDate } from "./date";
import { displayStreak, nextStreak, type StreakState } from "./streak";

/** テスト用の値を短く書くための関数 */
function state(currentStreak: number, longestStreak: number, lastStudyDate: string | null): StreakState {
  return { currentStreak, longestStreak, lastStudyDate };
}

describe("nextStreak（解いたあとの値）", () => {
  it("初めて解いたら 1 日目", () => {
    expect(nextStreak(null, "2026-11-17")).toEqual(state(1, 1, "2026-11-17"));
  });

  it("昨日も解いていたら +1 し、最長記録も更新する", () => {
    expect(nextStreak(state(3, 3, "2026-11-16"), "2026-11-17")).toEqual(state(4, 4, "2026-11-17"));
  });

  it("同じ日に何回解いても増えない", () => {
    const once = nextStreak(state(3, 5, "2026-11-16"), "2026-11-17");
    const twice = nextStreak(once, "2026-11-17");
    expect(twice).toEqual(state(4, 5, "2026-11-17"));
  });

  it("1日空いたら 1 日目から数え直し、最長記録は残す", () => {
    // 15日に解いて、16日は解かず、17日に解いた
    expect(nextStreak(state(7, 7, "2026-11-15"), "2026-11-17")).toEqual(state(1, 7, "2026-11-17"));
  });

  it("月・年をまたいでも続けて数える", () => {
    expect(nextStreak(state(2, 2, "2026-11-30"), "2026-12-01").currentStreak).toBe(3);
    expect(nextStreak(state(2, 2, "2026-12-31"), "2027-01-01").currentStreak).toBe(3);
  });

  it("日付の境目：日本の 23:59 と 0:00 は別の日として数える", () => {
    // UTC の 14:59 ＝ 日本の 23:59、UTC の 15:00 ＝ 日本の翌日 0:00
    const before = jstDate(new Date("2026-11-16T14:59:59Z"));
    const after = jstDate(new Date("2026-11-16T15:00:00Z"));
    expect(before).toBe("2026-11-16");
    expect(after).toBe("2026-11-17");
    const first = nextStreak(null, before);
    expect(nextStreak(first, after)).toEqual(state(2, 2, "2026-11-17"));
  });

  it("日付の境目：UTC では同じ日でも、日本の日付が変われば +1 になる", () => {
    // どちらも UTC では 11月16日だが、日本では 16日の朝と 17日の朝
    const day1 = jstDate(new Date("2026-11-15T23:00:00Z")); // 日本の 16日 8:00
    const day2 = jstDate(new Date("2026-11-16T23:00:00Z")); // 日本の 17日 8:00
    expect(nextStreak(nextStreak(null, day1), day2).currentStreak).toBe(2);
  });
});

describe("displayStreak（画面に出す値）", () => {
  it("まだ解いたことがない人は 0 日、今日解けば 1 日", () => {
    expect(displayStreak(null, "2026-11-17")).toEqual({
      current: 0,
      longest: 0,
      studiedToday: false,
      ifStudyToday: 1,
    });
  });

  it("今日解いていれば、そのままの日数", () => {
    expect(displayStreak(state(4, 9, "2026-11-17"), "2026-11-17")).toEqual({
      current: 4,
      longest: 9,
      studiedToday: true,
      ifStudyToday: 4,
    });
  });

  it("最後に解いたのが昨日なら、まだ途切れていない（今日解けば +1）", () => {
    expect(displayStreak(state(4, 9, "2026-11-16"), "2026-11-17")).toEqual({
      current: 4,
      longest: 9,
      studiedToday: false,
      ifStudyToday: 5,
    });
  });

  it("おととい以前なら途切れているので 0 と表示する（最長記録は残す）", () => {
    expect(displayStreak(state(4, 9, "2026-11-15"), "2026-11-17")).toEqual({
      current: 0,
      longest: 9,
      studiedToday: false,
      ifStudyToday: 1,
    });
  });
});
