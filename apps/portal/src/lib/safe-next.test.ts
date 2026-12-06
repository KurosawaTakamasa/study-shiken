/*
  ログインのあとの戻り先（src/lib/safe-next.ts の safeNext）の単体テスト（2026-11-29）。
  外のサイトへ移動させる値（オープンリダイレクト）を、すべて /mypage に置きかえることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { CROSS_SITE_ORIGINS, safeNext } from "./safe-next";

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

  describe("情報Ⅰ・生物のサイトへ戻る（G-6）", () => {
    const allowed = ["https://joho1.study-shiken.com", "https://bio.study-shiken.com"];

    it("決めたサイトの URL は、そのまま使う", () => {
      expect(safeNext("https://joho1.study-shiken.com/record#account", allowed)).toBe("https://joho1.study-shiken.com/record#account");
      expect(safeNext("https://bio.study-shiken.com/history#account", allowed)).toBe("https://bio.study-shiken.com/history#account");
    });

    it("一覧にないサイト・似た名前・名前の入った URL・http の URL は、/mypage にする", () => {
      for (const v of [
        "https://evil.example/record",
        "https://joho1.study-shiken.com.evil.example/record",
        "https://joho1.study-shiken.com@evil.example/record",
        "https://user:pass@joho1.study-shiken.com/record",
        "http://joho1.study-shiken.com/record",
        "https://fe.study-shiken.com/mypage",
        "https://joho1.study-shiken.com\\@evil.example",
        "https://joho1.study-shiken.com/\t/x",
      ]) {
        expect(safeNext(v, allowed)).toBe("/mypage");
      }
    });

    it("本番の一覧は、情報Ⅰ・生物の2つだけ", () => {
      expect([...CROSS_SITE_ORIGINS]).toEqual(allowed);
    });
  });
});
