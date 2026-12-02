/*
  ログインのあとの戻り先（src/lib/safe-next.ts の safeNext）の単体テスト（2026-11-29）。
  外のサイトへ移動させる値（オープンリダイレクト）を、すべて /mypage に置きかえることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("このサイトの中のパスは、そのまま使う", () => {
    expect(safeNext("/mypage")).toBe("/mypage");
    expect(safeNext("/about")).toBe("/about");
    expect(safeNext("/legal/terms?x=1")).toBe("/legal/terms?x=1");
  });

  it("ないとき・外のサイトの URL・// や \\ で始まる値は、/mypage にする", () => {
    for (const v of [null, "", "mypage", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)"]) {
      expect(safeNext(v)).toBe("/mypage");
    }
  });

  it("タブ・改行などの制御文字が入った値も、/mypage にする（ブラウザが取り除くと \"//evil.example\" になるため）", () => {
    for (const v of ["/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/mypage\u0000"]) {
      expect(safeNext(v)).toBe("/mypage");
    }
  });
});
