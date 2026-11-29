/*
  用語の SNS 用の画像（word-og-image.tsx）で使うフォントに、すべての用語の名前・読みの字が入っているかの単体テスト。
  入っていない字は画像で「□」になるので（その用語は名前を出さない画像になる）、用語を足したときに気づけるようにします。
*/
import fs from "node:fs";
import path from "node:path";

import { TERMS } from "@study-shiken/bio-core/terms";
import { describe, expect, it } from "vitest";

import { covers, fontCodePoints } from "./font-coverage";

const points = fontCodePoints(new Uint8Array(fs.readFileSync(path.join(process.cwd(), "src/assets/fonts/NotoSansJP-Bold-og.ttf"))));

describe("SNS 用の画像のフォント", () => {
  it("フォントの文字の表を読める（かなと、よく使う漢字が入っている）", () => {
    expect(covers("あいうアイウ生物基礎第章", points)).toBe(true);
    expect(covers("𠮷", points)).toBe(false);
  });

  it("すべての用語の名前と読みの字が、フォントに入っている", () => {
    const missing = TERMS.filter((t) => !covers(t.term + t.reading, points)).map((t) => t.term);
    expect(missing).toEqual([]);
  });
});
