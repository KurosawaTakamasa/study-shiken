/*
  形の確認（check.ts・blocks.ts）の単体テスト。
  正しい問題はエラー0件、よくある書きまちがいは止まることを確かめます。
*/
import { describe, expect, test } from "vitest";

import { checkBlocks, splitBold } from "./blocks";
import { answerPositions, checkQuestion, usedFigures } from "./check";
import type { QuestionBody, QuestionKey } from "./types";

/** 正しい形の問題（図とグラフと会話文を含む中問） */
function sample(): { body: QuestionBody; key: QuestionKey } {
  const body: QuestionBody = {
    id: "bio-0100",
    exam: "bio",
    subject: "kiso",
    field: 1,
    lec: "1-5",
    style: "kyotsu",
    status: "draft",
    topic: "酵素の実験",
    fictional: true,
    lead: [
      { t: "p", text: "次の実験を行った。" },
      {
        t: "graph",
        x: { label: "時間", unit: "分", min: 0, max: 10, step: 2 },
        y: { label: "酸素の量", unit: "相対値", min: 0, max: 80, step: 20 },
        series: [{ name: "実験1", points: [[0, 0], [2, 40], [4, 40]] }],
        alt: "実験1は2分まで増え、そのあと一定。",
        fictional: true,
      },
      { t: "figure", src: "/figures/ch1/plant-cell.png", alt: "植物細胞の模式図", width: 800, height: 640, labels: [{ text: "a", x: 26, y: 52 }] },
      { t: "talk", lines: [{ who: "生徒", text: "なぜだろう。" }] },
    ],
    parts: [
      { no: 1, skill: "data", stem: [{ t: "p", text: "問1" }], choices: { t: "list", items: ["あ", "い", "う"] }, marks: 1 },
      { no: 2, skill: "knowledge", stem: [{ t: "p", text: "問2" }], choices: { t: "list", items: ["あ", "い", "う", "え"] }, marks: 2, unordered: true },
    ],
  };
  const key: QuestionKey = {
    id: "bio-0100",
    parts: [
      { no: 1, answer: [1], scoring: "each", points: 4, partial: [{ mark: 1, choice: 0, points: 1 }], expl: [{ t: "p", text: "解説" }] },
      { no: 2, answer: [0, 3], scoring: "unordered", points: 3, expl: [{ t: "p", text: "解説" }], choiceNotes: [{ choice: 1, note: "誤解" }] },
    ],
    sources: [
      { kind: "material", ref: "生物基礎/第1章_生物の特徴/1-5_酵素のはたらき.pptx" },
      { kind: "figure", ref: "生物基礎/図/第1章/植物細胞.png", note: "public/figures/ch1/plant-cell.png" },
    ],
  };
  return { body, key };
}

describe("checkQuestion", () => {
  test("正しい形の問題はエラー0件", () => {
    const { body, key } = sample();
    expect(checkQuestion(body, key)).toEqual([]);
  });

  test("よくある書きまちがいを見つける", () => {
    const { body, key } = sample();
    body.lec = "2-1"; // 分野1 なのに第2章のレクチャー
    body.parts[1].unordered = undefined; // key は順不同なのに、画面に「順序を問わない」と出ない
    key.parts[0].answer = [5]; // 選択肢は3つ
    key.sources = key.sources.filter((s) => s.kind !== "figure"); // 図のコピー元がない
    const errors = checkQuestion(body, key).join("\n");
    expect(errors).toMatch(/分野1（第1章）のレクチャーではありません/);
    expect(errors).toMatch(/unordered/);
    expect(errors).toMatch(/範囲/);
    expect(errors).toMatch(/図のコピー元/);
  });

  test("部分点は each だけ・正解と同じ選択肢に付けない", () => {
    const { body, key } = sample();
    key.parts[0].partial = [{ mark: 1, choice: 1, points: 1 }];
    expect(checkQuestion(body, key).join("\n")).toMatch(/正解と同じ/);
  });

  test("key の小問が足りない・ID が違う", () => {
    const { body, key } = sample();
    key.id = "bio-0101";
    key.parts = [key.parts[0]];
    const errors = checkQuestion(body, key).join("\n");
    expect(errors).toMatch(/問2 の正解がありません/);
    expect(errors).toMatch(/key.id/);
  });
});

describe("checkBlocks", () => {
  test("グラフの点が軸の外・x が逆順なら止まる", () => {
    const errors = checkBlocks([
      {
        t: "graph",
        x: { label: "x", min: 0, max: 10, step: 1 },
        y: { label: "y", min: 0, max: 10, step: 1 },
        series: [{ name: "s", points: [[5, 3], [2, 20]] }],
        alt: "説明",
      },
    ]).join("\n");
    expect(errors).toMatch(/範囲の外/);
    expect(errors).toMatch(/小さい順/);
  });
  test("図の alt がない・src の形が違うと止まる（public の外を読ませない）", () => {
    const errors = checkBlocks([{ t: "figure", src: "../secret.png", alt: "", width: 10, height: 10 }]).join("\n");
    expect(errors).toMatch(/src/);
    expect(errors).toMatch(/alt/);
  });
  test("知らない部品・使えない項目は止まる", () => {
    expect(checkBlocks([{ t: "html", text: "<b>x</b>" }]).join()).toMatch(/知らない部品/);
    expect(checkBlocks([{ t: "p", text: "x", html: "y" }]).join()).toMatch(/使えない項目/);
  });
});

test("usedFigures と answerPositions", () => {
  const { body, key } = sample();
  expect(usedFigures(body, key)).toEqual(["/figures/ch1/plant-cell.png"]);
  expect([...answerPositions([key]).entries()].sort()).toEqual([
    [0, 1],
    [1, 1],
    [3, 1],
  ]);
});

test("splitBold", () => {
  expect(splitBold("答えは **②** です")).toEqual([
    { text: "答えは ", bold: false },
    { text: "②", bold: true },
    { text: " です", bold: false },
  ]);
});
