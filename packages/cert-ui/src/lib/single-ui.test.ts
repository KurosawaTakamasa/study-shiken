/*
  1問ずつのモードの画面の関数のテスト（single-ui.ts）。
*/
import { describe, expect, it } from "vitest";

import { parseOrderQuery } from "./single-ui";

describe("parseOrderQuery", () => {
  it("知っている出し方を読む", () => {
    expect(parseOrderQuery("order=wrong")).toBe("wrong");
    expect(parseOrderQuery("?order=unanswered")).toBe("unanswered");
  });
  it("ない・知らない値は、おすすめ順にする", () => {
    expect(parseOrderQuery("")).toBe("recommended");
    expect(parseOrderQuery("order=all")).toBe("recommended");
  });
});
