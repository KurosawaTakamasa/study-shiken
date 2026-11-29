/*
  scripts/lib/content-rules.ts（形式チェック）の単体テスト。
  正しい見本の1問を用意し、それを「わざと1か所だけ壊して」、
  チェックがその誤りを見つけられるかを確かめます。
*/
import { describe, expect, it } from "vitest";

import type { QuestionBody, QuestionKey } from "../../shared/types/question";
import { buildSummary, checkPool, checkQuestion } from "./content-rules";

/** 正しい見本の本文 */
function body(overrides: Partial<QuestionBody> = {}): QuestionBody {
  return {
    id: "alg-0001",
    source: "original",
    category: "algorithm",
    subCategory: "array",
    difficulty: 2,
    theme: "見本",
    blocks: [
      { t: "lead", text: "{{a}} と {{b}} に入れる答えの組合せを選べ。" },
      { t: "code", text: "x ← {{a}}\ny ← {{b}}" },
      { t: "choices", head: ["a", "b"], rows: [["1", "2"], ["3", "4"], ["5", "6"], ["7", "8"]] },
    ],
    optionCount: 4,
    status: "draft",
    ...overrides,
  };
}

/** 正しい見本の正解・解説 */
function key(overrides: Partial<QuestionKey> = {}): QuestionKey {
  return {
    id: "alg-0001",
    answer: "ウ",
    aim: "ねらい",
    expl: [{ t: "p", text: "解説" }],
    choiceNotes: [
      ["ア", "誤り"],
      ["イ", "誤り"],
      ["ウ", "正しい"],
      ["エ", "誤り"],
    ],
    ...overrides,
  };
}

describe("checkQuestion（1問のチェック）", () => {
  it("正しい問題はエラーも警告もない", () => {
    expect(checkQuestion(body(), key())).toEqual({ errors: [], warnings: [] });
  });

  it("分野に合わない subCategory はエラー", () => {
    expect(checkQuestion(body({ subCategory: "crypto" }), key()).errors).toHaveLength(1);
  });

  it("問題IDの頭と分野が合わなければエラー", () => {
    expect(checkQuestion(body({ category: "security", subCategory: "crypto" }), key()).errors).toHaveLength(1);
  });

  it("optionCount と解答群の選択肢の数が違えばエラー", () => {
    expect(checkQuestion(body({ optionCount: 5 }), key()).errors.join()).toMatch(/optionCount/);
  });

  it("正解が選択肢の範囲の外ならエラー", () => {
    expect(checkQuestion(body(), key({ answer: "オ" })).errors.join()).toMatch(/選択肢の範囲.*の外/);
  });

  it("choiceNotes が足りない・順番が違うとエラー", () => {
    const short = key({ choiceNotes: [["ア", "x"], ["イ", "x"], ["ウ", "x"]] });
    const swapped = key({ choiceNotes: [["イ", "x"], ["ア", "x"], ["ウ", "x"], ["エ", "x"]] });
    expect(checkQuestion(body(), short).errors.join()).toMatch(/choiceNotes/);
    expect(checkQuestion(body(), swapped).errors.join()).toMatch(/choiceNotes/);
  });

  it("本文の空欄と解答群の見出しが一致しなければエラー", () => {
    const blocks = body().blocks.map((b) => (b.t === "code" ? { ...b, text: "x ← {{c}}" } : b));
    expect(checkQuestion(body({ blocks }), key()).errors.join()).toMatch(/一致しません/);
  });

  it("名前つきの空欄があるのに、解答群が表の形でなければエラー", () => {
    const blocks = [
      { t: "lead" as const, text: "{{a}} に入れる答えを選べ。" },
      { t: "list" as const, items: ["1", "2", "3", "4"] },
    ];
    expect(checkQuestion(body({ blocks }), key()).errors.join()).toMatch(/表の形/);
  });

  it("図（SVG）に実行されるコードがあればエラー", () => {
    const withSvg = (svg: string) => body({ blocks: [...body().blocks, { t: "svg" as const, svg, alt: "円の図" }] });
    expect(checkQuestion(withSvg('<svg><circle r="5"/></svg>'), key()).errors).toEqual([]);
    expect(checkQuestion(withSvg("<svg><script>alert(1)</script></svg>"), key()).errors.join()).toMatch(/SVG/);
    expect(checkQuestion(withSvg('<svg onload="alert(1)"></svg>'), key()).errors.join()).toMatch(/SVG/);
  });

  it("図（SVG）に role があればエラー（role と説明は、図を包む要素に付けるため。2026-11-29）", () => {
    const withSvg = (svg: string) => body({ blocks: [...body().blocks, { t: "svg" as const, svg, alt: "円の図" }] });
    expect(checkQuestion(withSvg('<svg role="img"><circle r="5"/></svg>'), key()).errors.join()).toMatch(/role/);
  });

  it("解答群がないとエラー", () => {
    expect(checkQuestion(body({ blocks: [{ t: "p", text: "本文だけ" }] }), key()).errors.join()).toMatch(/解答群/);
  });
});

describe("checkPool（全体のチェック）", () => {
  it("片方しかない問題、ファイル名と id の不一致、形式の誤りを見つける", () => {
    const r = checkPool(
      [
        { name: "alg-0001", data: body() },
        { name: "alg-0002", data: body() }, //                      id が alg-0001 のまま
        { name: "alg-0003", data: { ...body(), choiceNote: [] } }, // 知らない項目（つづりの誤り）
      ],
      [
        { name: "alg-0001", data: key() },
        { name: "alg-0009", data: key({ id: "alg-0009" }) }, //       本文がない
      ],
    );
    const all = r.errors.join("\n");
    expect(all).toMatch(/alg-0002\.json：ファイル名と id/);
    expect(all).toMatch(/alg-0003\.json：形式が違います/);
    expect(all).toMatch(/alg-0009：本文/);
    expect(all).toMatch(/alg-0002：正解・解説/);
    expect(r.bodies.map((b) => b.id)).toEqual(["alg-0001"]);
  });
});

describe("buildSummary（問題数の表）", () => {
  it("分野 × 難易度の数を数える", () => {
    const lines = buildSummary([body(), body({ id: "alg-0002", difficulty: 3 })]);
    expect(lines).toContain("アルゴリズム・プログラミング\t0\t1\t1\t2");
  });
});
