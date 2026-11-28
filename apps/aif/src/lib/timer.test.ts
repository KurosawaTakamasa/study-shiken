/*
  残り時間の計算（timer.ts）の単体テスト。
  （採点・出題などの純粋な関数のテストは、packages/aif-core/src/logic.test.ts に移した。2026-11-29 MX-7 後半）
*/
import { describe, expect, it } from "vitest";

import { formatClock, remainingSeconds } from "./timer";

describe("残り時間", () => {
  it("残り時間は切り上げで、0 より小さくならない", () => {
    expect(remainingSeconds(10_500, 0)).toBe(11);
    expect(remainingSeconds(0, 5_000)).toBe(0);
    expect(formatClock(5405)).toBe("90:05");
    expect(formatClock(59)).toBe("0:59");
  });
});
