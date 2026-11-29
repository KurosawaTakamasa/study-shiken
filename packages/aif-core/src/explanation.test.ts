/*
  読みやすい形の解説（explanation.ts）の単体テスト。
  形の確認（checkExpl）・前の形への切り替え（explBlocksOf）・太字の分け方（splitBold）・文のつなげ方（explPlainText）を確かめる。
*/
import { describe, expect, it } from "vitest";

import { checkExpl, explBlocksOf, explPlainText, splitBold, type ExplBlock } from "./explanation";

const good: ExplBlock[] = [
  { t: "h", text: "なぜ B か" },
  { t: "p", text: "**B** が正解です。" },
  { t: "table", head: ["選択肢", "説明"], rows: [["A", "違う"], ["B", "正しい"]], caption: "表" },
  { t: "flow", steps: ["準備", "学習", "評価"] },
  { t: "nest", items: ["AI", "機械学習", "深層学習"] },
  { t: "ul", items: ["1つめ", "2つめ"] },
  { t: "point", text: "覚え方" },
];

describe("checkExpl", () => {
  it("決まりどおりなら、エラーなし", () => {
    expect(checkExpl(good)).toEqual([]);
  });

  it("空の並び・並びでないものはエラー", () => {
    expect(checkExpl([])).not.toEqual([]);
    expect(checkExpl("文")).not.toEqual([]);
  });

  it("表の行の数が見出しと合わないとエラー", () => {
    expect(checkExpl([{ t: "table", head: ["a", "b"], rows: [["1"]] }]).join()).toMatch(/rows\[0\]/);
  });

  it("表の列は2〜4個", () => {
    expect(checkExpl([{ t: "table", head: ["a"], rows: [["1"]] }]).join()).toMatch(/head/);
    expect(checkExpl([{ t: "table", head: ["a", "b", "c", "d", "e"], rows: [["1", "2", "3", "4", "5"]] }]).join()).toMatch(/head/);
  });

  it("流れの図は2〜6個、入れ子の図は2〜5個", () => {
    expect(checkExpl([{ t: "flow", steps: ["1つだけ"] }]).join()).toMatch(/steps/);
    expect(checkExpl([{ t: "nest", items: ["1", "2", "3", "4", "5", "6"] }]).join()).toMatch(/items/);
  });

  it("知らない部品・使えない項目・空の文はエラー", () => {
    expect(checkExpl([{ t: "svg", svg: "<svg/>" }]).join()).toMatch(/知らない/);
    expect(checkExpl([{ t: "p", text: "文", html: "<b>" }]).join()).toMatch(/html/);
    expect(checkExpl([{ t: "p", text: " " }]).join()).toMatch(/空/);
  });
});

describe("explBlocksOf", () => {
  it("expl があればそれを、なければ explanation を段落1つにして返す", () => {
    expect(explBlocksOf({ explanation: "前の形", expl: good })).toBe(good);
    expect(explBlocksOf({ explanation: "前の形" })).toEqual([{ t: "p", text: "前の形" }]);
    expect(explBlocksOf({ explanation: "前の形", expl: [] })).toEqual([{ t: "p", text: "前の形" }]);
  });
});

describe("gradeSet と expl", () => {
  it("expl がある問題は、choiceNotes を別に返さない（expl に取り込んでいるため）", async () => {
    const { gradeSet } = await import("./grading");
    const r = gradeSet(
      [{ id: "q1", domain: 1, answer: ["A"], explanation: "e", expl: good, choiceNotes: [["B", "違う"]] }],
      { q1: ["A"] },
    );
    expect(r.items[0].expl).toBe(good);
    expect(r.items[0].choiceNotes).toEqual([]);
  });
});

describe("splitBold", () => {
  it("**…** を太字の部分に分ける", () => {
    expect(splitBold("答えは **B** です")).toEqual([
      { text: "答えは ", bold: false },
      { text: "B", bold: true },
      { text: " です", bold: false },
    ]);
    expect(splitBold("飾りなし")).toEqual([{ text: "飾りなし", bold: false }]);
  });
});

describe("explPlainText", () => {
  it("すべての部品の文をつなげ、** を外す", () => {
    const text = explPlainText(good);
    expect(text).toContain("B が正解です。");
    expect(text).toContain("深層学習");
    expect(text).not.toContain("**");
  });
});
