/*
  文の飾りの読み分け（inline.ts）・解説の部品の確認（explanation.ts）・論点の一覧（topics.ts）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { checkExpl, explPlainText, type ExplBlock } from "./explanation";
import { blanksIn, lineLabel, parseInline, splitGuide } from "./inline";
import { AREAS, findTopic, TOPICS, topicName } from "./topics";

describe("parseInline・blanksIn", () => {
  it("太字と空欄を分ける", () => {
    expect(parseInline("i を {{ア}} から **要素数** まで")).toEqual([
      { kind: "text", text: "i を " },
      { kind: "blank", id: "ア" },
      { kind: "text", text: " から " },
      { kind: "bold", text: "要素数" },
      { kind: "text", text: " まで" },
    ]);
  });
  it("空欄の記号を、出てきた順に1回ずつ返す。カタカナ1字でないものは空欄にしない", () => {
    expect(blanksIn("{{イ}}{{ウ}} と {{イ}}、{{AB}}")).toEqual(["イ", "ウ"]);
  });
});

describe("splitGuide・lineLabel", () => {
  it("行の頭の｜と⎿を、命令と分ける", () => {
    expect(splitGuide("｜ ⎿ kaisu = kaisu + 1")).toEqual({ guide: "｜ ⎿ ", code: "kaisu = kaisu + 1" });
    expect(splitGuide("⎿⎿ bi = i")).toEqual({ guide: "⎿⎿ ", code: "bi = i" });
    expect(splitGuide("x = 1")).toEqual({ guide: "", code: "x = 1" });
  });
  it("行番号は (01) の形。100行以上なら3桁", () => {
    expect(lineLabel(3, 12)).toBe("(03)");
    expect(lineLabel(3, 120)).toBe("(003)");
  });
});

describe("checkExpl", () => {
  const good: ExplBlock[] = [
    { t: "h", text: "空欄 ア" },
    { t: "p", text: "**②** が正解です。" },
    { t: "program", lines: ["x = 1", "⎿ y = x"], mark: [2] },
    { t: "trace", head: ["i", "sa", "kaisu"], rows: [["2", "9", "1"]] },
    { t: "calc", steps: ["1000 × 500 = 500000", "× 3 = 1500000"] },
    { t: "why", items: [["⓪", "誤り。"], ["①", "正しい。"]] },
    { t: "table", head: ["a", "b"], rows: [["1", "2"]] },
    { t: "flow", steps: ["a", "b"] },
    { t: "nest", items: ["a", "b"] },
    { t: "ul", items: ["a"] },
    { t: "point", text: "覚え方" },
  ];
  it("決まりどおりなら、エラーなし", () => {
    expect(checkExpl(good)).toEqual([]);
  });
  it("行番号の範囲・トレース表の列の数・選択肢の理由の形が違えばエラー", () => {
    const errors = checkExpl([
      { t: "program", lines: ["x = 1"], mark: [2] },
      { t: "trace", head: ["i", "x"], rows: [["1"]] },
      { t: "why", items: [["⓪"]] },
      { t: "p", text: "a", extra: 1 },
      { t: "svg" },
    ]);
    expect(errors).toHaveLength(5);
  });
  it("文をつなげると、** が外れて全部の部品の文が入る", () => {
    const text = explPlainText(good);
    expect(text).toContain("② が正解です。");
    expect(text).toContain("⓪ 誤り。");
    expect(text).toContain("⎿ y = x");
  });
});

describe("論点の一覧", () => {
  it("90論点と追加の7論点。ID は重ならず、分野は (1)〜(4)", () => {
    expect(TOPICS).toHaveLength(97);
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(97);
    expect(TOPICS.filter((t) => t.rank !== null)).toHaveLength(90);
    expect(TOPICS.every((t) => AREAS.some((a) => a.id === t.area))).toBe(true);
  });
  it("ID で探せる。知らない ID は名前のかわりに ID を返す", () => {
    expect(findTopic("P01")?.rank).toBe(1);
    expect(topicName("A07")).toContain("平均値と中央値");
    expect(topicName("Z99")).toBe("Z99");
  });
});

describe("markLabel", () => {
  it("解答群は ⓪①…、数値は数字、マークなしは −", async () => {
    const { markLabel } = await import("./types");
    expect(markLabel("choice", "2")).toBe("②");
    expect(markLabel("choice", "10")).toBe("ⓐ");
    expect(markLabel("digit", "7")).toBe("7");
    expect(markLabel("digit", null)).toBe("−");
  });
});
