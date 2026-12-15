/*
  PhraseWrap の文節の分け方のテスト（2026-12-16）。
  入口の「試験を選ぶ」のカードで、語の途中で折れていた文を、文節の切れ目でだけ折り返せるかを確かめる。
*/

import { describe, expect, it } from "vitest";

import { phrasesOf } from "./PhraseWrap";

describe("phrasesOf：文を文節に分ける", () => {
  it("つなげると、もとの文と同じ（文字を足したり消したりしない）", () => {
    for (const s of ["本番と同じ65問・90分の模擬試験", "Python 3 エンジニア認定実践試験", "AWS 認定 ソリューションアーキテクト アソシエイト"]) {
      expect(phrasesOf(s).join("")).toBe(s);
    }
  });

  it("「模擬試験」「実践試験」「ソリューションアーキテクト」は1つの文節のまま（語の途中に切れ目がない）", () => {
    expect(phrasesOf("本番と同じ65問・90分の模擬試験").some((p) => p.endsWith("模擬試験"))).toBe(true);
    expect(phrasesOf("Python 3 エンジニア認定実践試験").some((p) => p.includes("実践試験"))).toBe(true);
    expect(phrasesOf("AWS 認定 ソリューションアーキテクト アソシエイト").some((p) => p.includes("ソリューションアーキテクト"))).toBe(true);
  });
});
