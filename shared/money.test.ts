/*
  shared/money.ts（金額の表示）の単体テスト。
  3けたごとのカンマと、末尾の「円」が付くことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { PLAN_PRICES } from "./billing";
import { formatYen } from "./money";

describe("formatYen", () => {
  it("3けたごとにカンマを入れ、末尾に「円」を付ける", () => {
    expect(formatYen(1200)).toBe("1,200円");
    expect(formatYen(1234567)).toBe("1,234,567円");
  });

  it("1000円より小さい金額にはカンマを入れない", () => {
    expect(formatYen(0)).toBe("0円");
    expect(formatYen(400)).toBe("400円");
  });

  it("プランの価格（PLAN_PRICES）も同じ形になる", () => {
    // 料金ページ・特定商取引法の表記などに出る形。価格を変えても形は変わらないことを確かめる
    expect(formatYen(PLAN_PRICES.monthly)).toMatch(/^\d{1,3}(,\d{3})*円$/);
    expect(formatYen(PLAN_PRICES.pass)).toMatch(/^\d{1,3}(,\d{3})*円$/);
  });
});
