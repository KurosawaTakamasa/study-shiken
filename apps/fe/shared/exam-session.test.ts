/*
  shared/exam-session.ts（残り時間などの計算）の単体テスト。
  時刻は引数で渡せるので、実際に時間を待たなくても「100分後」などを確かめられます。
*/
import { describe, expect, it } from "vitest";

import {
  createSession,
  elapsedSec,
  flaggedNumbers,
  formatDuration,
  formatRemaining,
  isTimeUp,
  remainingMs,
  toggleAnswer,
  unansweredNumbers,
} from "./exam-session";

const MIN = 60 * 1000;
const T0 = 1_000_000_000_000; // 見本の「開始した時刻」

describe("createSession（セッションを作る）", () => {
  it("終了時刻は 開始時刻＋試験時間。解答とチェックは問題数分の空で始まる", () => {
    const s = createSession("s1", "full-01", 20, 100, T0);
    expect(s.deadline).toBe(T0 + 100 * MIN);
    expect(s.answers).toHaveLength(20);
    expect(s.answers.every((a) => a === null)).toBe(true);
    expect(s.flags.every((f) => f === false)).toBe(true);
  });

  it("制限なしなら終了時刻は null", () => {
    expect(createSession("s1", "mini-01", 5, null, T0).deadline).toBeNull();
  });
});

describe("remainingMs / isTimeUp（残り時間と時間切れ）", () => {
  const deadline = T0 + 25 * MIN;

  it("終了時刻から今の時刻を引いた残り時間を返す", () => {
    expect(remainingMs(deadline, T0 + 5 * MIN)).toBe(20 * MIN);
  });

  it("終了時刻を過ぎたら 0。終了時刻ちょうどで時間切れ", () => {
    expect(remainingMs(deadline, deadline + 999)).toBe(0);
    expect(isTimeUp(deadline, deadline - 1)).toBe(false);
    expect(isTimeUp(deadline, deadline)).toBe(true);
  });

  it("制限なしなら、残り時間は null で、時間切れにならない", () => {
    expect(remainingMs(null, T0)).toBeNull();
    expect(isTimeUp(null, T0 + 1000 * MIN)).toBe(false);
  });
});

describe("formatRemaining（残り時間の表示）", () => {
  it("1時間以上は 時:分:秒、それ未満は 分:秒", () => {
    expect(formatRemaining(100 * MIN)).toBe("1:40:00");
    expect(formatRemaining(4 * MIN + 59_000)).toBe("4:59");
  });

  it("秒の端数は切り上げる", () => {
    expect(formatRemaining(500)).toBe("0:01");
    expect(formatRemaining(0)).toBe("0:00");
  });
});

describe("elapsedSec（かかった時間）", () => {
  it("開始から今までの秒数。制限時間を超えた分は数えない", () => {
    const s = { startedAt: T0, deadline: T0 + 25 * MIN };
    expect(elapsedSec(s, T0 + 10 * MIN)).toBe(600);
    expect(elapsedSec(s, T0 + 60 * MIN)).toBe(25 * 60);
    expect(elapsedSec({ startedAt: T0, deadline: null }, T0 + 60 * MIN)).toBe(3600);
  });
});

describe("unansweredNumbers / flaggedNumbers（未解答・見直しチェックの問題番号）", () => {
  it("1から数えた問題番号を返す", () => {
    expect(unansweredNumbers(["ア", null, "ウ", null])).toEqual([2, 4]);
    expect(flaggedNumbers([false, true, true, false])).toEqual([2, 3]);
  });
});

describe("formatDuration（かかった時間の表示）", () => {
  it("分と秒、1時間以上なら時間も付ける", () => {
    expect(formatDuration(754)).toBe("12分34秒");
    expect(formatDuration(3723)).toBe("1時間2分3秒");
  });
});

describe("toggleAnswer（解答ボタンを押したとき。M5）", () => {
  it("未解答の問題で押すと、その記号を選ぶ", () => {
    expect(toggleAnswer([null, null], 1, "イ")).toEqual([null, "イ"]);
  });
  it("別の記号を押すと、選び直す", () => {
    expect(toggleAnswer(["ア", null], 0, "ウ")).toEqual(["ウ", null]);
  });
  it("選んでいる記号をもう一度押すと、未解答に戻す（本番の CBT と同じ）", () => {
    expect(toggleAnswer(["ア", "イ"], 0, "ア")).toEqual([null, "イ"]);
  });
  it("元の配列は変えない", () => {
    const before: ("ア" | null)[] = ["ア"];
    toggleAnswer(before, 0, "ア");
    expect(before).toEqual(["ア"]);
  });
});
