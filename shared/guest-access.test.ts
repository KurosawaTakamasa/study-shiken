/*
  shared/guest-access.ts の単体テスト。
  ゲスト（ログインしていない人）が解けるのは、模擬試験の第1〜3回と練習の第1〜5回だけで、
  境目の前後と、おかしな値のときに「解けない」側に倒れることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { GUEST_LOGIN_REQUIRED_MESSAGE, GUEST_SET_LIMIT, isGuestSet } from "./guest-access";

describe("isGuestSet（ゲストが解けるセットか）", () => {
  it("模擬試験は第1〜3回だけ", () => {
    expect(isGuestSet({ mode: "mock", number: 1 })).toBe(true);
    expect(isGuestSet({ mode: "mock", number: 3 })).toBe(true);
    expect(isGuestSet({ mode: "mock", number: 4 })).toBe(false);
    expect(isGuestSet({ mode: "mock", number: 10 })).toBe(false);
  });

  it("練習は第1〜5回だけ", () => {
    expect(isGuestSet({ mode: "practice", number: 1 })).toBe(true);
    expect(isGuestSet({ mode: "practice", number: 5 })).toBe(true);
    expect(isGuestSet({ mode: "practice", number: 6 })).toBe(false);
    expect(isGuestSet({ mode: "practice", number: 30 })).toBe(false);
  });

  it("番号がおかしい（0 以下・小数・数でない）ときや、知らないモードは、解けない側に倒す", () => {
    expect(isGuestSet({ mode: "mock", number: 0 })).toBe(false);
    expect(isGuestSet({ mode: "mock", number: -1 })).toBe(false);
    expect(isGuestSet({ mode: "mock", number: 1.5 })).toBe(false);
    expect(isGuestSet({ mode: "mock", number: Number.NaN })).toBe(false);
    expect(isGuestSet({ mode: "unknown" as never, number: 1 })).toBe(false);
  });

  it("回の数の決まりは、模擬試験3・練習5（開発者の決定 2026-11-16）", () => {
    expect(GUEST_SET_LIMIT).toEqual({ mock: 3, practice: 5 });
  });

  it("断るときのメッセージは、ログインすれば解けることと、登録が無料であることを伝える", () => {
    expect(GUEST_LOGIN_REQUIRED_MESSAGE).toContain("ログイン");
    expect(GUEST_LOGIN_REQUIRED_MESSAGE).toContain("無料");
  });
});
