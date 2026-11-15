/*
  shared/playground-limit.ts（擬似言語を動かす画面の、1日の実行回数の数え方）の単体テスト。
  確かめること：
    1. 無料は1日5回まで。使うたびに残りが減り、0 より下にはならない
    2. 日付（日本の日付）が変わったら、0 回に戻る
    3. 保存されていた値がおかしいとき（壊れた JSON・負の数・未来の日付など）は、安全な値に直す
    4. 有料会員は、何回使っていても制限なし
*/

import { describe, expect, it } from "vitest";

import { jstDate } from "./date";
import { FREE_RUNS_PER_DAY, recordRun, remainingLabel, remainingRuns, sanitizeRunCount } from "./playground-limit";

const TODAY = "2026-11-15";

describe("sanitizeRunCount（保存されていた値を安全な値に直す）", () => {
  it("何も保存されていなければ、今日は 0 回", () => {
    expect(sanitizeRunCount(null, TODAY)).toEqual({ date: TODAY, count: 0 });
  });

  it("今日の分が正しく保存されていれば、そのまま使う", () => {
    expect(sanitizeRunCount('{"date":"2026-11-15","count":3}', TODAY)).toEqual({ date: TODAY, count: 3 });
  });

  it("きのうの分は、日付が変わったので 0 回に戻す", () => {
    expect(sanitizeRunCount('{"date":"2026-11-14","count":5}', TODAY)).toEqual({ date: TODAY, count: 0 });
  });

  it("未来の日付（時計を変えた、書き換えた など）は、今日の 0 回として扱う", () => {
    expect(sanitizeRunCount('{"date":"2099-01-01","count":2}', TODAY)).toEqual({ date: TODAY, count: 0 });
  });

  it("壊れた JSON や、形の違う値は 0 回として扱う（例外を出さない）", () => {
    const broken = [
      "",
      "{",
      "null",
      "5",
      '"2026-11-15"',
      "[]",
      '{"date":"2026-11-15"}',
      '{"count":2}',
      '{"date":20261115,"count":2}',
      '{"date":"2026/11/15","count":2}',
      '{"date":"2026-11-15","count":"2"}',
    ];
    for (const raw of broken) {
      expect(sanitizeRunCount(raw, TODAY)).toEqual({ date: TODAY, count: 0 });
    }
  });

  it("負の数・小数の回数は 0 回として扱う", () => {
    expect(sanitizeRunCount('{"date":"2026-11-15","count":-3}', TODAY).count).toBe(0);
    expect(sanitizeRunCount('{"date":"2026-11-15","count":1.5}', TODAY).count).toBe(0);
  });

  it("上限より多い回数は、上限に丸める（残りがマイナスにならない）", () => {
    const saved = sanitizeRunCount('{"date":"2026-11-15","count":999}', TODAY);
    expect(saved.count).toBe(FREE_RUNS_PER_DAY);
    expect(remainingRuns(saved, TODAY)).toBe(0);
  });
});

describe("remainingRuns・recordRun（残りの回数と、1回使ったあとの値）", () => {
  it("無料は1日5回", () => {
    expect(FREE_RUNS_PER_DAY).toBe(5);
    expect(remainingRuns({ date: TODAY, count: 0 }, TODAY)).toBe(5);
  });

  it("使うたびに 1 回ずつ減り、5回使うと 0 になる。それ以上使っても 0 のまま", () => {
    let saved = sanitizeRunCount(null, TODAY);
    const seen: number[] = [];
    for (let i = 0; i < 7; i++) {
      saved = recordRun(saved, TODAY);
      seen.push(remainingRuns(saved, TODAY));
    }
    expect(seen).toEqual([4, 3, 2, 1, 0, 0, 0]);
  });

  it("recordRun は、もとの値を書き換えない", () => {
    const saved = { date: TODAY, count: 2 };
    expect(recordRun(saved, TODAY)).toEqual({ date: TODAY, count: 3 });
    expect(saved).toEqual({ date: TODAY, count: 2 });
  });

  it("日付が変わったら、残りは5回に戻り、次の1回は 1 から数える", () => {
    const yesterday = { date: "2026-11-14", count: 5 };
    expect(remainingRuns(yesterday, TODAY)).toBe(5);
    expect(recordRun(yesterday, TODAY)).toEqual({ date: TODAY, count: 1 });
  });

  it("日本の日付で区切る（日本の 0 時 ＝ UTC の前の日の 15 時に、日付が変わる）", () => {
    // 日本の 11/15 23:59 に5回使い切った
    const used = { date: jstDate(new Date("2026-11-15T14:59:00Z")), count: 5 };
    expect(used.date).toBe("2026-11-15");
    // 1分後（日本の 11/16 0:00）には、また使える
    const next = jstDate(new Date("2026-11-15T15:00:00Z"));
    expect(next).toBe("2026-11-16");
    expect(remainingRuns(used, next)).toBe(5);
  });

  it("有料会員は、何回使っていても制限なし", () => {
    expect(remainingRuns({ date: TODAY, count: 0 }, TODAY, true)).toBe(Infinity);
    expect(remainingRuns({ date: TODAY, count: 5 }, TODAY, true)).toBe(Infinity);
  });
});

describe("remainingLabel（画面に出す文）", () => {
  it("無料は残りの回数、有料会員は「制限なし」", () => {
    expect(remainingLabel(3)).toBe("今日の残り：3回");
    expect(remainingLabel(0)).toBe("今日の残り：0回");
    expect(remainingLabel(Infinity)).toBe("有料会員：回数の制限なし");
  });
});
