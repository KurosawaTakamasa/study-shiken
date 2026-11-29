/*
  jp-phrase.ts（文節の切れ目に「折り返してよい印」を入れる関数）の単体テスト。
  BudouX の本物の文節の分け方を使って、iPhone で言葉の途中で折れていた文が、文節の切れ目にだけ印が入ることを確かめます。
  （apps/aif の vitest.config.ts が、packages/ui のテストも読み込んで動かす）
*/
import { jaModel, Parser } from "budoux";
import { describe, expect, it } from "vitest";

import { insertPhraseBreaks, stripPhraseBreaks, ZWSP } from "./jp-phrase";

const parser = new Parser(jaModel);
const parse = (s: string) => parser.parse(s);
/** 印を「|」に置き換えて、目で見て分かるようにする */
const show = (s: string) => s.replaceAll(ZWSP, "|");

describe("insertPhraseBreaks", () => {
  it("言葉の途中には印を入れない（開発者の画面で折れていた「模試」「メニュー」「正解した」）", () => {
    // 開発者のスクリーンショット（2026-11-30）に出ていた文と、その中で折れていた言葉
    const cases: [string, string[]][] = [
      ["AWS AI プラクティショナー模試", ["模試"]],
      ["出し方：おすすめ順（未解答 → 間違えた → 正解した）", ["間違えた", "正解した"]],
      ["この範囲の問題 439問（まだ解いていない 401問・前に間違えた 1問）", ["間違えた", "解いていない"]],
    ];
    for (const [text, words] of cases) {
      const out = show(insertPhraseBreaks(text, parse));
      for (const w of words) expect(out, text).toContain(w);
    }
  });

  it("文節の切れ目に印が入り、印を取ると元の文に戻る", () => {
    const text = "1つの分野から10問を、時間の制限なしで解きます。";
    const out = insertPhraseBreaks(text, parse);
    expect(out).toContain(ZWSP);
    expect(stripPhraseBreaks(out)).toBe(text);
  });

  it("なかぐろ・縦線のあとでも折り返せる（長いカタカナのつながりが、1行に入らず途中で折れないように）", () => {
    const out = show(insertPhraseBreaks("スタック・キュー・連結リスト｜擬似言語", parse));
    expect(out).toContain("・|キュー");
    expect(out).toContain("｜|");
  });

  it("2回かけても同じ（印を入れ直すだけで、ふえない）", () => {
    const once = insertPhraseBreaks("模擬試験の結果と解説", parse);
    expect(insertPhraseBreaks(once, parse)).toBe(once);
  });

  it("日本語のない文・1文字の文は、そのまま返す", () => {
    expect(insertPhraseBreaks("AWS AIF-C01", parse)).toBe("AWS AIF-C01");
    expect(insertPhraseBreaks("問", parse)).toBe("問");
  });
});
