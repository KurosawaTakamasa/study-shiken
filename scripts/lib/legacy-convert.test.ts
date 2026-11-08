/*
  scripts/lib/legacy-convert.ts（既存問題の変換）の単体テスト。
  実際の既存ファイルは使わず、小さな見本のデータで変換の決まりを確かめます。
*/
import { describe, expect, it } from "vitest";

import { questionBodySchema, questionKeySchema } from "../../shared/types/question-schema";
import {
  convertLegacySets,
  makeQuestionId,
  toCategory,
  toDifficulty,
  type LegacyQuestion,
  type LegacySet,
} from "./legacy-convert";

/** 見本の1問を作る。overrides で一部の項目だけ変えられる */
function legacyQuestion(overrides: Partial<LegacyQuestion> = {}): LegacyQuestion {
  return {
    field: "アルゴリズム",
    level: "基礎",
    theme: "見本",
    answer: "イ",
    blocks: [
      { t: "lead", text: "{{}} に入れる正しい答えを選べ。" },
      { t: "grid", items: ["1", "2", "3", "4"] },
    ],
    aim: "ねらい",
    expl: [{ t: "p", text: "解説" }],
    choiceNotes: [
      ["ア", "誤り"],
      ["イ", "正しい"],
      ["ウ", "誤り"],
      ["エ", "誤り"],
    ],
    ...overrides, // 「...」＝ オブジェクトの中身を展開する。あとに書いた項目が前の同じ項目を上書きする
  };
}

describe("toCategory / toDifficulty（分野と難易度の変換）", () => {
  it("分野を英語の値に直す", () => {
    expect(toCategory("アルゴリズム")).toBe("algorithm");
    expect(toCategory("情報セキュリティ")).toBe("security");
  });

  it("難易度を数字に直す。「～」（全角チルダ）と「〜」（波ダッシュ）の両方を受け付ける", () => {
    expect(toDifficulty("基礎")).toBe(1);
    expect(toDifficulty("基礎～応用")).toBe(2);
    expect(toDifficulty("基礎〜応用")).toBe(2);
    expect(toDifficulty("応用")).toBe(3);
  });

  it("知らない値はエラーにする（黙って変な値で取り込まない）", () => {
    expect(() => toCategory("ネットワーク")).toThrow();
    expect(() => toDifficulty("やさしい")).toThrow();
  });
});

describe("makeQuestionId（問題IDの組み立て）", () => {
  it("4桁になるように 0 を足す", () => {
    expect(makeQuestionId("algorithm", 1)).toBe("alg-0001");
    expect(makeQuestionId("security", 27)).toBe("sec-0027");
  });
});

describe("convertLegacySets（まとめて変換）", () => {
  const sets: LegacySet[] = [
    {
      id: "sample-01",
      group: "sample",
      title: "お試し",
      minutes: 25,
      questions: [
        legacyQuestion(),
        legacyQuestion({ field: "情報セキュリティ", level: "基礎～応用" }),
      ],
    },
    {
      id: "mini-01",
      group: "mini",
      title: "ミニ1",
      minutes: 25,
      questions: [legacyQuestion({ level: "応用" })],
    },
  ];
  const result = convertLegacySets(sets);

  it("分野ごとに、出てきた順に問題IDを振る（セットをまたいでも続き番号）", () => {
    expect(result.bodies.map((b) => b.id)).toEqual(["alg-0001", "sec-0001", "alg-0002"]);
  });

  it("本文と正解・解説に分け、仮の値（未分類・verified・legacy）を入れる", () => {
    const body = result.bodies[0];
    expect(body).toMatchObject({
      source: "legacy",
      category: "algorithm",
      subCategory: "unclassified",
      difficulty: 1,
      optionCount: 4,
      status: "verified",
    });
    // 本文に正解が混ざっていないこと（正解はサーバー側だけに置くため）
    expect(body).not.toHaveProperty("answer");
    expect(result.keys[0]).toMatchObject({ id: "alg-0001", answer: "イ" });
  });

  it("変換結果がスキーマ（型）どおりである", () => {
    for (const b of result.bodies) expect(questionBodySchema.safeParse(b).success).toBe(true);
    for (const k of result.keys) expect(questionKeySchema.safeParse(k).success).toBe(true);
  });

  it("元のセットと問題番号の対応表を作る", () => {
    expect(result.map.sets[0].questionIds).toEqual(["alg-0001", "sec-0001"]);
    expect(result.map.sets[1].questionIds).toEqual(["alg-0002"]);
    expect(result.map.questions["alg-0002"]).toEqual({ set: "mini-01", no: 1 });
  });

  it("解答群が1つでない問題があればエラーにする", () => {
    const broken: LegacySet = { ...sets[0], questions: [legacyQuestion({ blocks: [{ t: "p", text: "解答群なし" }] })] };
    expect(() => convertLegacySets([broken])).toThrow(/解答群/);
  });
});
