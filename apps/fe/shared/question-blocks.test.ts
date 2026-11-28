/*
  shared/question-blocks.ts の単体テスト。
  describe ＝ テストのまとまり、it ＝ テスト1つ、expect(実際の値).toBe(期待する値) ＝ 確かめる、という書き方です。
*/
import { describe, expect, it } from "vitest";

import { countOptions, findAnswerGroups, findBlankLabels, findNamedBlanks } from "./question-blocks";
import type { Block } from "./types/question";

describe("findBlankLabels（空欄の名前を探す）", () => {
  it("名前つきの空欄と、名前のない空欄を、出てきた順に返す", () => {
    expect(findBlankLabels("{{a}} と {{b}} と {{}}")).toEqual(["a", "b", ""]);
  });

  it("空欄がなければ空の配列を返す", () => {
    expect(findBlankLabels("空欄のない文")).toEqual([]);
  });

  it("5文字以上や空白を含むものは空欄とみなさない（学校用アプリと同じ）", () => {
    expect(findBlankLabels("{{abcde}} {{a b}}")).toEqual([]);
  });
});

describe("findNamedBlanks（本文の名前つき空欄を集める）", () => {
  const blocks: Block[] = [
    { t: "lead", text: "{{a}} と {{b}} に入れる答えを選べ。" },
    { t: "code", text: "x ← {{a}}\ny ← {{}}" },
    { t: "table", head: ["i", "{{c}}"], rows: [["1", "2"]] },
    // 解答群の中の文字は数えない
    { t: "choices", head: ["a", "b"], rows: [["{{z}}", "1"], ["2", "3"]] },
  ];

  it("重複と名前のない空欄を除き、表の中も含めて集める", () => {
    expect(findNamedBlanks(blocks)).toEqual(["a", "b", "c"]);
  });
});

describe("findAnswerGroups と countOptions（解答群と選択肢の数）", () => {
  it("表の形は行の数、一覧の形は items の数が選択肢の数になる", () => {
    const blocks: Block[] = [
      { t: "p", text: "本文" },
      { t: "choices", head: ["a"], rows: [["1"], ["2"], ["3"]] },
    ];
    const groups = findAnswerGroups(blocks);
    expect(groups).toHaveLength(1);
    expect(countOptions(groups[0])).toBe(3);
    expect(countOptions({ t: "grid", items: ["1", "2", "3", "4", "5"] })).toBe(5);
    expect(countOptions({ t: "list", items: ["1", "2"] })).toBe(2);
  });
});
