/*
  間をあけてくり返す決まり（spaced.ts）の単体テスト。
  時刻は引数で渡すので、「3日後」などもその場で確かめられます。
*/
import { describe, expect, it } from "vitest";

import { buildQueue, DAY_MS, MAX_BOX, nextQueue, review, sanitizeProgress, summarize, type Progress } from "./spaced";

const T0 = Date.UTC(2026, 10, 29);

describe("review（1回答えたあとの記録）", () => {
  it("初めての用語で覚えていたら箱1で、1日後に出す", () => {
    const r = review(undefined, true, T0);
    expect(r).toEqual({ box: 1, due: T0 + DAY_MS, right: 1, wrong: 0, last: T0 });
  });

  it("覚えているたびに箱が上がり、間が 1→3→7→14→30日 と長くなる。いちばん上で止まる", () => {
    let r = review(undefined, true, T0);
    const gaps: number[] = [];
    for (let i = 0; i < 6; i++) {
      r = review(r, true, T0);
      gaps.push((r.due - T0) / DAY_MS);
    }
    expect(gaps).toEqual([3, 7, 14, 30, 30, 30]);
    expect(r.box).toBe(MAX_BOX);
  });

  it("覚えていなければ、どの箱からでも箱0に戻り、すぐ出す", () => {
    const high = { box: 4, due: T0, right: 4, wrong: 0, last: T0 };
    const r = review(high, false, T0 + 5);
    expect(r.box).toBe(0);
    expect(r.due).toBe(T0 + 5);
    expect(r.wrong).toBe(1);
  });
});

describe("buildQueue（1回に出す用語の並び）", () => {
  const p: Progress = {
    a: { box: 3, due: T0 - 10, right: 3, wrong: 0, last: 0 }, // 時期が来た・よく覚えている
    b: { box: 0, due: T0 - 1, right: 0, wrong: 1, last: 0 }, // 時期が来た・覚えていない
    c: { box: 2, due: T0 + DAY_MS, right: 2, wrong: 0, last: 0 }, // 時期がまだ
  };
  const slugs = ["a", "b", "c", "d", "e"]; // d・e はまだ見ていない

  it("覚えていない用語（箱の小さい用語）から、次にまだ見ていない用語。時期がまだの用語は出さない", () => {
    expect(buildQueue(slugs, p, T0)).toEqual(["b", "a", "d", "e"]);
  });

  it("数の上限を守る", () => {
    expect(buildQueue(slugs, p, T0, 2)).toEqual(["b", "a"]);
  });

  it("先取りのときは、時期がまだの用語も時期の早い順に足す", () => {
    expect(buildQueue(slugs, p, T0, 10, true)).toEqual(["b", "a", "d", "e", "c"]);
  });
});

describe("nextQueue（1枚答えたあとの並び）", () => {
  it("覚えていたら、先頭を取り除くだけ", () => {
    expect(nextQueue(["a", "b", "c"], true)).toEqual(["b", "c"]);
  });
  it("まだなら、3枚あとにもう一度入れる（残りが少なければ最後に）", () => {
    expect(nextQueue(["a", "b", "c", "d", "e"], false)).toEqual(["b", "c", "d", "a", "e"]);
    expect(nextQueue(["a", "b"], false)).toEqual(["b", "a"]);
    expect(nextQueue(["a"], false)).toEqual(["a"]);
    expect(nextQueue([], false)).toEqual([]);
  });
});

describe("summarize と sanitizeProgress", () => {
  it("覚えた（箱2以上）・練習中・まだ見ていない・時期が来た数と、次の時期", () => {
    const p: Progress = {
      a: { box: 2, due: T0 + 3 * DAY_MS, right: 2, wrong: 0, last: 0 },
      b: { box: 1, due: T0 + DAY_MS, right: 1, wrong: 0, last: 0 },
    };
    expect(summarize(["a", "b", "c"], p, T0)).toEqual({ total: 3, mastered: 1, learning: 1, unseen: 1, due: 0, nextDue: T0 + DAY_MS });
  });

  it("形の違う記録・知らない用語の記録は捨てる", () => {
    const raw = {
      a: { box: 1, due: 1, right: 1, wrong: 0, last: 1 },
      b: { box: 9, due: 1, right: 1, wrong: 0, last: 1 },
      c: { box: 1, due: "x", right: 1, wrong: 0, last: 1 },
      zz: { box: 1, due: 1, right: 1, wrong: 0, last: 1 },
    };
    expect(Object.keys(sanitizeProgress(raw, new Set(["a", "b", "c"])))).toEqual(["a"]);
    expect(sanitizeProgress([1, 2])).toEqual({});
    expect(sanitizeProgress(null)).toEqual({});
  });
});
