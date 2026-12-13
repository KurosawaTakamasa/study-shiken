/*
  playground-import.ts（問題のプログラムを /playground に持っていく）の単体テスト。
  localStorage を使う saveImport・peekImport・clearImport は画面の通し確認で見るので、ここでは
  ブラウザがなくても動く programFromBlocks と parseImport を確かめます。
*/

import { describe, expect, it } from "vitest";

import type { Block } from "@/types/question";

import { IMPORT_MAX_AGE_MS, parseImport, programFromBlocks } from "./playground-import";

describe("programFromBlocks：問題文の部品から、動かすプログラムを作る", () => {
  it("code の部品がなければ null（リンクを出さない）", () => {
    const blocks: Block[] = [
      { t: "lead", text: "次の記述中の空欄に入れる正しい答えを選べ。" },
      { t: "list", items: ["1", "2"] },
    ];
    expect(programFromBlocks(blocks)).toBeNull();
  });

  it("code の部品を、上から順に空の行をはさんでつなぐ（code 以外の部品は入れない）", () => {
    const blocks: Block[] = [
      { t: "code", text: "○整数型: f()\n  return 1" },
      { t: "p", text: "説明の文" },
      { t: "code", text: "整数型: x ← f()" },
    ];
    expect(programFromBlocks(blocks)).toEqual({
      source: "○整数型: f()\n  return 1\n\n整数型: x ← f()",
      hasBlanks: false,
    });
  });

  it("空欄 {{a}} は［a］に、名前のない空欄 {{}} は［　］に置き換える", () => {
    const blocks: Block[] = [{ t: "code", text: "x ← {{a}}\nif ({{ b }})\n  y ← {{}}\nendif" }];
    expect(programFromBlocks(blocks)).toEqual({
      source: "x ← ［a］\nif (［b］)\n  y ← ［　］\nendif",
      hasBlanks: true,
    });
  });
});

describe("parseImport：localStorage から読んだ値を確かめる", () => {
  const now = 1_800_000_000_000;
  const good = { questionId: "alg-0123", source: "x ← 1", hasBlanks: true, savedAt: now - 1000 };

  it("正しい形なら受け取る", () => {
    expect(parseImport(JSON.stringify(good), now)).toEqual({ questionId: "alg-0123", source: "x ← 1", hasBlanks: true });
  });

  it("ない・JSON でない・形がちがうときは null", () => {
    expect(parseImport(null, now)).toBeNull();
    expect(parseImport("{", now)).toBeNull();
    expect(parseImport("123", now)).toBeNull();
    expect(parseImport(JSON.stringify({ ...good, source: 5 }), now)).toBeNull();
    expect(parseImport(JSON.stringify({ ...good, savedAt: "x" }), now)).toBeNull();
  });

  it("10分より古いもの・未来の時刻のものは使わない", () => {
    expect(parseImport(JSON.stringify({ ...good, savedAt: now - IMPORT_MAX_AGE_MS - 1 }), now)).toBeNull();
    expect(parseImport(JSON.stringify({ ...good, savedAt: now + 120_000 }), now)).toBeNull();
    expect(parseImport(JSON.stringify({ ...good, savedAt: now - IMPORT_MAX_AGE_MS }), now)).not.toBeNull();
  });

  it("問題の ID の形でない文字は画面に出さない・長すぎるプログラムは切る・hasBlanks は true のときだけ true", () => {
    const r = parseImport(
      JSON.stringify({ ...good, questionId: "<b>x</b>", source: "a".repeat(30000), hasBlanks: "yes" }),
      now,
    );
    expect(r?.questionId).toBe("");
    expect(r?.source.length).toBe(20000);
    expect(r?.hasBlanks).toBe(false);
  });
});
