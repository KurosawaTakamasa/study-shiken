/*
  単体テストで使う「見本の問題」（テストのためだけに作った小さな問題。本物の問題ではない）。
  ファイル名を .test-helper.ts にしているのは、Vitest がこのファイルそのものをテストとして動かさないようにするためです
  （Vitest は 〜.test.ts だけをテストとして動かす）。
*/
import type { QuestionBody, QuestionKey } from "./types";

/** 大問（第3問型）の見本。ア（解答群）・イウ（数値2桁）・エオ（順不同・部分点）の3つの採点の単位 */
export function sampleDaimon(): { body: QuestionBody; key: QuestionKey } {
  return {
    body: {
      id: "j1-9001",
      exam: "joho1",
      status: "draft",
      kind: "daimon",
      slot: "3",
      title: "テスト用の大問",
      area: 3,
      topics: ["P01", "P07"],
      indexBase: 0,
      points: 25,
      blocks: [
        { t: "p", text: "このプログラムでは，配列の添字は0から始まる。" },
        { t: "program", lines: ["Data = [1, 2, 3]", "i を 0 から {{ア}} まで 1 ずつ増やしながら繰り返す:", "⎿ goukei = goukei + Data[i]"] },
        { t: "group", id: "g1", title: "ア の解答群", choices: ["1", "2", "3"] },
        { t: "p", text: "合計は {{イ}}{{ウ}} である。正しいものは {{エ}}・{{オ}} である。" },
        { t: "group", id: "g2", choices: ["a", "b", "c", "d"] },
      ],
      blanks: [
        { id: "ア", type: "choice", group: "g1" },
        { id: "イ", type: "digit" },
        { id: "ウ", type: "digit" },
        { id: "エ", type: "choice", group: "g2" },
        { id: "オ", type: "choice", group: "g2" },
      ],
    },
    key: {
      id: "j1-9001",
      items: [
        { blanks: ["ア"], answer: ["1"], points: 5 },
        { blanks: ["イ", "ウ"], answer: ["0", "6"], points: 10 },
        { blanks: ["エ", "オ"], answer: ["0", "2"], points: 10, order: "any", scoring: "each" },
      ],
      expl: [{ t: "p", text: "解説" }],
      sources: [{ title: "テスト", url: "https://example.com/", checked: "2026-11-29" }],
    },
  };
}

/** 小問（第1問型）の見本。分野と論点を変えられる */
export function sampleShomon(id: string, area: 1 | 2 | 3 | 4, topic: string): { body: QuestionBody; key: QuestionKey } {
  return {
    body: {
      id,
      exam: "joho1",
      status: "reviewed",
      kind: "shomon",
      slot: "1",
      title: `テスト用の小問 ${id}`,
      area,
      topics: [topic],
      indexBase: null,
      points: 5,
      blocks: [
        { t: "p", text: "正しいものは {{ア}} である。" },
        { t: "group", id: "g1", choices: ["x", "y"] },
      ],
      blanks: [{ id: "ア", type: "choice", group: "g1" }],
    },
    key: {
      id,
      items: [{ blanks: ["ア"], answer: ["1"], points: 5 }],
      expl: [{ t: "p", text: "解説" }],
      sources: [{ title: "テスト", url: "https://example.com/", checked: "2026-11-29" }],
    },
  };
}
