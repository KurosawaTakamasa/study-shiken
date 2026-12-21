/*
  ログインのあとの戻り先（src/lib/safe-next.ts の safeNext）の単体テスト（2026-11-29）。
  外のサイトへ移動させる値（オープンリダイレクト）を、すべて /mypage に置きかえることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { CROSS_SITE_BASES, safeNext } from "./safe-next";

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

  describe("情報Ⅰ・生物のサイトへ戻る（G-6。2026-12-21 の PM-4 で study-shiken.com/joho1・/bio に移した）", () => {
    const allowed = ["https://study-shiken.com/joho1", "https://study-shiken.com/bio"];

    it("決めたサイトの URL は、そのまま使う", () => {
      expect(safeNext("https://study-shiken.com/joho1/record#account", allowed)).toBe("https://study-shiken.com/joho1/record#account");
      expect(safeNext("https://study-shiken.com/bio/history#account", allowed)).toBe("https://study-shiken.com/bio/history#account");
      expect(safeNext("https://study-shiken.com/joho1", allowed)).toBe("https://study-shiken.com/joho1");
    });

    it("一覧にないサイト・頭の続きに字がある道・頭の外へ出る道・名前の入った URL・http の URL は、/mypage にする", () => {
      for (const v of [
        "https://evil.example/joho1/record",
        "https://study-shiken.com.evil.example/joho1/record",
        "https://study-shiken.com@evil.example/joho1/record",
        "https://user:pass@study-shiken.com/joho1/record",
        "http://study-shiken.com/joho1/record",
        "https://study-shiken.com/mypage",
        "https://study-shiken.com/joho1x/record",
        "https://study-shiken.com/joho1/../mypage",
        "https://study-shiken.com/fe/mypage",
        // 移す前の古い住所（転送用の Worker が新しい住所へ 301 で送る）も、もう受け付けない
        "https://joho1.study-shiken.com/record",
        "https://study-shiken.com/joho1\\@evil.example",
        "https://study-shiken.com/joho1/\t/x",
      ]) {
        expect(safeNext(v, allowed), v).toBe("/mypage");
      }
    });

    it("本番の一覧は、情報Ⅰ・生物の2つだけ", () => {
      expect([...CROSS_SITE_BASES]).toEqual(allowed);
    });
  });
});
