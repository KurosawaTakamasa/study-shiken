/*
  形式チェック（check.ts）の単体テスト。
  正しい見本ではエラーが出ないこと、よくある書き間違いのそれぞれで、分かる説明のエラーが出ることを確かめる。
*/
import { describe, expect, it } from "vitest";

import { checkQuestion } from "./check";
import { sampleDaimon, sampleShomon } from "./fixtures.test-helper";

describe("checkQuestion", () => {
  it("正しい大問・小問はエラーなし", () => {
    const d = sampleDaimon();
    expect(checkQuestion(d.body, d.key)).toEqual([]);
    const s = sampleShomon("j1-9002", 2, "D01");
    expect(checkQuestion(s.body, s.key)).toEqual([]);
  });

  it("配点：大問の型の点・key の合計と違えばエラー", () => {
    const d = sampleDaimon();
    d.body.points = 20;
    const errors = checkQuestion(d.body, d.key);
    expect(errors.some((e) => e.includes("第3問の配点は 25 点"))).toBe(true);
    expect(errors.some((e) => e.includes("配点の合計（25）"))).toBe(true);
  });

  it("空欄：問題文にない空欄・宣言していない空欄・採点の単位に入っていない空欄", () => {
    const d = sampleDaimon();
    d.body.blanks.push({ id: "カ", type: "digit" });
    d.body.blocks.push({ t: "p", text: "{{キ}} を答えよ。" });
    const errors = checkQuestion(d.body, d.key);
    expect(errors).toEqual(
      expect.arrayContaining([
        "j1-9001：空欄 カ が問題文の中にありません（{{カ}} と書いてください）",
        "j1-9001：問題文の {{キ}} が blanks にありません",
        "j1-9001：空欄 カ は、ちょうど1つの採点の単位に入れてください（今は 0 つ）",
      ]),
    );
  });

  it("正解の値：解答群の数を超える番号・数値でない値はエラー", () => {
    const d = sampleDaimon();
    d.key.items[0].answer = ["3"]; // 解答群 g1 は3つ（0〜2）
    d.key.items[1].answer = ["0", "x"];
    const errors = checkQuestion(d.body, d.key);
    expect(errors.filter((e) => e.includes("選べない値"))).toHaveLength(2);
  });

  it("添字の始まり：プログラムがあるのに indexBase がない・文に書いていない", () => {
    const d = sampleDaimon();
    d.body.indexBase = null;
    expect(checkQuestion(d.body, d.key).some((e) => e.includes("indexBase を 0 か 1"))).toBe(true);
    const e = sampleDaimon();
    e.body.indexBase = 1; // 文には「添字は0から」と書いてある
    expect(checkQuestion(e.body, e.key).some((m) => m.includes("「添字は1から」と書いてください"))).toBe(true);
  });

  it("部分点は割り切れる配点だけ・順不同は2つ以上・論点は一覧にあるものだけ", () => {
    const d = sampleDaimon();
    d.key.items[2].points = 9;
    d.key.items[0].order = "any";
    d.body.topics = ["P99"];
    const errors = checkQuestion(d.body, d.key);
    expect(errors.some((e) => e.includes("割り切れる"))).toBe(true);
    expect(errors.some((e) => e.includes("順不同（any）は空欄が2つ以上"))).toBe(true);
    expect(errors.some((e) => e.includes("論点の一覧にない ID です：P99"))).toBe(true);
  });

  it("小問の決まり（slot は 1・5点）と、出典の形", () => {
    const s = sampleShomon("j1-9002", 1, "S01");
    s.body.slot = "3";
    s.key.sources = [{ title: "x", url: "http://example.com", checked: "11/29" }];
    const errors = checkQuestion(s.body, s.key);
    expect(errors.some((e) => e.includes('slot は "1"'))).toBe(true);
    expect(errors.some((e) => e.includes("https の url"))).toBe(true);
    expect(errors.some((e) => e.includes("checked は"))).toBe(true);
  });
});
