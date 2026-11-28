/*
  src/lib/inline-text.ts（空欄・太字の分解）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { parseInline } from "./inline-text";

describe("parseInline（空欄・太字に分ける）", () => {
  it("書き方の約束がなければ、ふつうの文字1つになる", () => {
    expect(parseInline("ただの文")).toEqual([{ kind: "text", text: "ただの文" }]);
  });

  it("空欄（名前つき・名前なし）を取り出す", () => {
    expect(parseInline("x ← {{a}}，y ← {{}}")).toEqual([
      { kind: "text", text: "x ← " },
      { kind: "blank", label: "a" },
      { kind: "text", text: "，y ← " },
      { kind: "blank", label: "" },
    ]);
  });

  it("太字は1つずつ分け、中の空欄も取り出す", () => {
    expect(parseInline("**A** と **{{b}} の値**")).toEqual([
      { kind: "bold", children: [{ kind: "text", text: "A" }] },
      { kind: "text", text: " と " },
      {
        kind: "bold",
        children: [
          { kind: "blank", label: "b" },
          { kind: "text", text: " の値" },
        ],
      },
    ]);
  });

  it("HTML のタグのような文字も、ふつうの文字として残す（表示時に実行されない）", () => {
    expect(parseInline("<script>alert(1)</script>")).toEqual([
      { kind: "text", text: "<script>alert(1)</script>" },
    ]);
  });

  it("空の文字列は空の配列になる", () => {
    expect(parseInline("")).toEqual([]);
  });
});
