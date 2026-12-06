/*
  shared/single-mode.ts（1問ずつモードと解き直しの判断）の単体テスト。

  完了条件（08-roadmap.md の M3）：1問ずつモードで分野・難易度の絞り込みが動く
*/
import { describe, expect, it } from "vitest";

import {
  applySingleOrder,
  canShuffleUnanswered,
  countPool,
  matchesFilter,
  orderForSingle,
  parseFilter,
  parseShuffle,
  parseSingleOrder,
  retryQuestionIds,
  rowsToOvercome,
  shuffle,
  summarizeSingle,
  type HistoryRow,
  type QuestionMeta,
} from "./single-mode";

const questions: QuestionMeta[] = [
  { id: "alg-0001", category: "algorithm", subCategory: "array", difficulty: 1 },
  { id: "alg-0002", category: "algorithm", subCategory: "sort", difficulty: 2 },
  { id: "alg-0003", category: "algorithm", subCategory: "array", difficulty: 3 },
  { id: "sec-0001", category: "security", subCategory: "crypto", difficulty: 2 },
];

/** 記録を1行作る。日時は「11月 day 日」 */
let rowNo = 0;
function row(questionId: string, correct: boolean, day: number, overcome = false): HistoryRow {
  rowNo += 1;
  return {
    id: `h${rowNo}`,
    questionId,
    correct,
    answeredAt: `2026-11-${String(day).padStart(2, "0")}T00:00:00.000Z`,
    overcome,
  };
}

describe("parseFilter（画面から届く条件を確かめる）", () => {
  it("省略・null は「すべて」", () => {
    const all = { category: null, subCategory: null, difficulty: null, subCategories: null, difficulties: null };
    expect(parseFilter({})).toEqual(all);
    expect(parseFilter(null)).toEqual(all);
  });

  it("正しい値はそのまま受け付ける", () => {
    expect(parseFilter({ category: "algorithm", subCategory: "array", difficulty: 2 })).toEqual({
      category: "algorithm",
      subCategory: "array",
      difficulty: 2,
      subCategories: null,
      difficulties: null,
    });
  });

  it("いくつかの値の条件（2026-12-01）：決まった値の一覧を受け付け、同じ値は1つにまとめる", () => {
    expect(parseFilter({ subCategories: ["array", "crypto", "array"], difficulties: [1, 3] })).toMatchObject({
      subCategories: ["array", "crypto"],
      difficulties: [1, 3],
    });
  });

  it("いくつかの値の条件：決まった値以外・空の一覧・長すぎる一覧は断る", () => {
    expect(() => parseFilter({ subCategories: ["array", "unknown"] })).toThrow();
    expect(() => parseFilter({ difficulties: [1, 4] })).toThrow();
    expect(() => parseFilter({ subCategories: [] })).toThrow();
    expect(() => parseFilter({ difficulties: [] })).toThrow();
    expect(() => parseFilter({ subCategories: Array(100).fill("array") })).toThrow();
    expect(() => parseFilter({ subCategories: "array" })).toThrow(); // 一覧でない
  });

  it("決まった値以外は断る", () => {
    expect(() => parseFilter({ category: "network" })).toThrow();
    expect(() => parseFilter({ difficulty: 4 })).toThrow();
    expect(() => parseFilter({ subCategory: "' OR 1=1" })).toThrow();
  });

  it("分野と細かい分野の組合せがおかしければ断る", () => {
    expect(() => parseFilter({ category: "security", subCategory: "array" })).toThrow();
  });

  it("仮の値だった「未分類（unclassified）」は、もう受け付けない（M8 で全問を分類して消したため）", () => {
    expect(() => parseFilter({ subCategory: "unclassified" })).toThrow();
  });
});

describe("matchesFilter（絞り込み）", () => {
  // いくつかの値の条件は、省略したら null（すべて）にして渡す
  const ids = (f: Partial<Parameters<typeof matchesFilter>[1]>) =>
    questions
      .filter((q) =>
        matchesFilter(q, { category: null, subCategory: null, difficulty: null, subCategories: null, difficulties: null, ...f }),
      )
      .map((q) => q.id);

  it("分野で絞る", () => {
    expect(ids({ category: "security", subCategory: null, difficulty: null })).toEqual(["sec-0001"]);
  });

  it("難易度で絞る", () => {
    expect(ids({ category: null, subCategory: null, difficulty: 2 })).toEqual(["alg-0002", "sec-0001"]);
  });

  it("分野・細かい分野・難易度を組み合わせて絞る", () => {
    expect(ids({ category: "algorithm", subCategory: "array", difficulty: 3 })).toEqual(["alg-0003"]);
  });

  it("条件なしなら全部", () => {
    expect(ids({ category: null, subCategory: null, difficulty: null })).toHaveLength(4);
  });

  it("細かい分野をいくつか選ぶと、そのどれかに当てはまる問題", () => {
    expect(ids({ subCategories: ["sort", "crypto"] })).toEqual(["alg-0002", "sec-0001"]);
  });

  it("細かい分野と難易度をいくつか選ぶと、両方に当てはまる問題", () => {
    expect(ids({ subCategories: ["array", "crypto"], difficulties: [1, 2] })).toEqual(["alg-0001", "sec-0001"]);
  });

  it("1つの値の条件と、いくつかの値の条件は「かつ」でつなぐ", () => {
    expect(ids({ category: "algorithm", subCategories: ["array", "crypto"] })).toEqual(["alg-0001", "alg-0003"]);
  });
});

describe("countPool（細かい分野ごと・難易度ごとの数）", () => {
  it("分類ごとに数える", () => {
    expect(countPool(questions)).toEqual({
      subCategory: { array: 2, sort: 1, crypto: 1 },
      difficulty: { 1: 1, 2: 2, 3: 1 },
    });
  });
});

describe("orderForSingle（出す順番）", () => {
  it("未解答 → 前回まちがえた → 前回正解した の順", () => {
    const history = [row("alg-0001", true, 1), row("alg-0002", false, 2)];
    expect(orderForSingle(questions, history)).toEqual([
      { id: "alg-0003", progress: "unanswered" },
      { id: "sec-0001", progress: "unanswered" },
      { id: "alg-0002", progress: "wrong" },
      { id: "alg-0001", progress: "correct" },
    ]);
  });

  it("「前回」はいちばん新しい記録で決まる（まちがえたあと正解したら「正解」）", () => {
    const history = [row("alg-0001", false, 1), row("alg-0001", true, 5)];
    const order = orderForSingle(questions.slice(0, 1), history);
    expect(order).toEqual([{ id: "alg-0001", progress: "correct" }]);
  });

  it("同じ状況の中では、古い記録の問題から", () => {
    const history = [row("alg-0001", false, 9), row("alg-0002", false, 3), row("alg-0003", false, 6)];
    expect(orderForSingle(questions.slice(0, 3), history).map((x) => x.id)).toEqual([
      "alg-0002",
      "alg-0003",
      "alg-0001",
    ]);
  });
});

describe("retryQuestionIds・rowsToOvercome（解き直しと克服済み）", () => {
  it("まちがえて、まだ克服していない問題だけが対象", () => {
    const history = [
      row("alg-0001", false, 1), //       対象
      row("alg-0002", false, 2, true), // 克服済み → 対象外
      row("alg-0003", true, 3), //        正解のみ → 対象外
    ];
    expect(retryQuestionIds(history)).toEqual(["alg-0001"]);
  });

  it("克服したあとに、またまちがえたら、もう一度対象になる", () => {
    const history = [row("alg-0001", false, 1, true), row("alg-0001", true, 2), row("alg-0001", false, 3)];
    expect(retryQuestionIds(history)).toEqual(["alg-0001"]);
  });

  it("まちがえたのが古い問題から出す", () => {
    const history = [row("sec-0001", false, 8), row("alg-0002", false, 4)];
    expect(retryQuestionIds(history)).toEqual(["alg-0002", "sec-0001"]);
  });

  it("正解したら、その問題のまちがいの記録（克服済みでないもの）を克服済みにする", () => {
    const a = row("alg-0001", false, 1);
    const b = row("alg-0001", false, 2);
    const done = row("alg-0001", false, 3, true);
    const other = row("alg-0002", false, 4);
    const ok = row("alg-0001", true, 5);
    expect(rowsToOvercome([a, b, done, other, ok], "alg-0001")).toEqual([a.id, b.id]);
  });
});

// ---------------------------------------------------------------
// 出し方（2026-11-29）
// ---------------------------------------------------------------
describe("出し方（parseSingleOrder・applySingleOrder・shuffle）", () => {
  const ordered = [
    { id: "a", progress: "unanswered" as const },
    { id: "b", progress: "wrong" as const },
    { id: "c", progress: "correct" as const },
    { id: "d", progress: "unanswered" as const },
  ];

  it("知っている出し方だけを受け付け、省略はおすすめ順", () => {
    expect(parseSingleOrder(undefined)).toBe("recommended");
    expect(parseSingleOrder("random")).toBe("random");
    expect(parseSingleOrder("unanswered")).toBe("unanswered");
    expect(parseSingleOrder("everything")).toBeNull();
  });

  it("おすすめ順はそのまま、未解答だけ・前回間違えただけは絞る", () => {
    expect(applySingleOrder(ordered, "recommended").map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
    expect(applySingleOrder(ordered, "unanswered").map((x) => x.id)).toEqual(["a", "d"]);
    expect(applySingleOrder(ordered, "wrong").map((x) => x.id)).toEqual(["b"]);
  });

  it("ランダムは同じ問題を並べかえ、元の並びは書き換えない", () => {
    // random がいつも 0 を返すと [b, c, d, a]（手で追える決まった並び）
    expect(applySingleOrder(ordered, "random", false, () => 0).map((x) => x.id)).toEqual(["b", "c", "d", "a"]);
    expect(ordered.map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
    expect(shuffle([1, 2, 3], () => 0.99).sort()).toEqual([1, 2, 3]);
  });
});

// ---------------------------------------------------------------
// 未解答の問題の順番（2026-12-06。順番どおり／ランダム）
// ---------------------------------------------------------------
describe("未解答の問題の順番（canShuffleUnanswered・parseShuffle・applySingleOrder）", () => {
  // orderForSingle の結果と同じ形（未解答 → 前回まちがえた → 前回正解した）
  const ordered = [
    { id: "u1", progress: "unanswered" as const },
    { id: "u2", progress: "unanswered" as const },
    { id: "u3", progress: "unanswered" as const },
    { id: "u4", progress: "unanswered" as const },
    { id: "w1", progress: "wrong" as const },
    { id: "c1", progress: "correct" as const },
  ];
  const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id);
  const shuffled = shuffle(["u1", "u2", "u3", "u4"], () => 0);

  it("順番どおり（既定）は今までと同じ並び", () => {
    expect(ids(applySingleOrder(ordered, "recommended"))).toEqual(["u1", "u2", "u3", "u4", "w1", "c1"]);
    expect(ids(applySingleOrder(ordered, "unanswered", false))).toEqual(["u1", "u2", "u3", "u4"]);
  });

  it("ランダムは未解答のまとまりの中だけを並べかえ、まちがえた → 正解した は変わらない", () => {
    expect(shuffled).not.toEqual(["u1", "u2", "u3", "u4"]);
    expect(ids(applySingleOrder(ordered, "unanswered", true, () => 0))).toEqual(shuffled);
    expect(ids(applySingleOrder(ordered, "recommended", true, () => 0))).toEqual([...shuffled, "w1", "c1"]);
  });

  it("ほかの出し方（ランダム・前回間違えただけ）では使わない", () => {
    expect(ids(applySingleOrder(ordered, "wrong", true, () => 0))).toEqual(["w1"]);
    expect(ids(applySingleOrder(ordered, "random", true, () => 0))).toEqual(ids(applySingleOrder(ordered, "random", false, () => 0)));
    expect(canShuffleUnanswered("recommended")).toBe(true);
    expect(canShuffleUnanswered("unanswered")).toBe(true);
    expect(canShuffleUnanswered("random")).toBe(false);
    expect(canShuffleUnanswered("wrong")).toBe(false);
  });

  it("API に届く値は true・false・省略だけを受け付ける", () => {
    expect(parseShuffle(undefined)).toBe(false);
    expect(parseShuffle(null)).toBe(false);
    expect(parseShuffle(true)).toBe(true);
    expect(parseShuffle(false)).toBe(false);
    expect(parseShuffle("1")).toBeNull();
    expect(parseShuffle(0)).toBeNull();
  });
});

// ---------------------------------------------------------------
// この回の結果のまとめ（2026-11-29）
// ---------------------------------------------------------------
describe("この回の結果のまとめ（summarizeSingle）", () => {
  /** 正誤だけを並べた記録を作る（summarizeSingle は correct だけを見る） */
  const records = (...results: boolean[]) => results.map((correct) => ({ correct }));

  it("解いた数・正解数・正答率（%）を出す", () => {
    expect(summarizeSingle(records(true, false, true, true))).toEqual({ answered: 4, correct: 3, rate: 75 });
  });

  it("正答率は四捨五入した整数（1/3 → 33%、2/3 → 67%）", () => {
    expect(summarizeSingle(records(true, false, false)).rate).toBe(33);
    expect(summarizeSingle(records(true, true, false)).rate).toBe(67);
  });

  it("全問正解は 100%、全問不正解は 0%", () => {
    expect(summarizeSingle(records(true, true)).rate).toBe(100);
    expect(summarizeSingle(records(false)).rate).toBe(0);
  });

  it("1問も解いていないときは、正答率を null にする（0 で割らない）", () => {
    expect(summarizeSingle([])).toEqual({ answered: 0, correct: 0, rate: null });
  });
});
