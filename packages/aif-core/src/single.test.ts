/* 1問ずつのモードの出す順番（single.ts）の単体テスト */
import { describe, expect, it } from "vitest";

import {
  canShuffleUnanswered,
  countByDomain,
  lastResults,
  parseDomainList,
  parseOrder,
  parseOrderQuery,
  parseShuffle,
  parseShuffleQuery,
  pickSingle,
  shuffle,
  summarizeSingle,
} from "./single";

const pool = [
  { id: "q1", domain: 1 as const },
  { id: "q2", domain: 1 as const },
  { id: "q3", domain: 1 as const },
  { id: "q4", domain: 1 as const },
  { id: "q5", domain: 2 as const },
];

describe("1問ずつのモード（pickSingle・lastResults）", () => {
  const history = [
    { questionId: "q1", correct: false, answeredAt: "2026-11-01T00:00:00Z" },
    { questionId: "q1", correct: true, answeredAt: "2026-11-02T00:00:00Z" }, // 最後は正解
    { questionId: "q2", correct: true, answeredAt: "2026-11-03T00:00:00Z" },
    { questionId: "q2", correct: false, answeredAt: "2026-11-04T00:00:00Z" }, // 最後はまちがい
    { questionId: "q3", correct: true, answeredAt: "2026-10-01T00:00:00Z" }, // 古く正解
  ];

  it("最後に解いたときの記録だけを使う", () => {
    expect(lastResults(history).get("q1")).toEqual({ correct: true, answeredAt: "2026-11-02T00:00:00Z" });
    expect(lastResults(history).get("q2")?.correct).toBe(false);
  });

  it("まだ解いていない → 前に間違えた → 前に正解した（古い順）の順", () => {
    const r = pickSingle(pool, history, 1);
    expect(r.ids).toEqual(["q4", "q2", "q3", "q1"]);
    expect(r.counts).toEqual({ total: 4, unanswered: 1, wrong: 1, correct: 2 });
  });

  it("分野で絞らないときは全部の分野、数は limit まで", () => {
    expect(pickSingle(pool, [], null, 3).ids).toEqual(["q1", "q2", "q3"]);
    expect(pickSingle(pool, [], null).counts.total).toBe(5);
  });

  it("出し方：未解答だけ・間違えた問題だけ（内訳の数は範囲全体のまま）（2026-11-29）", () => {
    expect(pickSingle(pool, history, 1, 10, "unanswered").ids).toEqual(["q4"]);
    const wrong = pickSingle(pool, history, 1, 10, "wrong");
    expect(wrong.ids).toEqual(["q2"]);
    expect(wrong.counts.total).toBe(4);
  });

  it("出し方：ランダムは、範囲の問題を解いたかどうかに関係なく並べかえる", () => {
    // random がいつも 0 を返すと、フィッシャー–イェーツでは [q2, q3, q4, q1] になる（手で追える決まった並び）
    const r = pickSingle(pool, history, 1, 10, "random", false, () => 0);
    expect(r.ids).toEqual(["q2", "q3", "q4", "q1"]);
    expect([...r.ids].sort()).toEqual(["q1", "q2", "q3", "q4"]);
  });
});

describe("shuffle・parseOrder", () => {
  it("shuffle は元の並びを書き換えず、同じ要素を並べかえる", () => {
    const list = [1, 2, 3, 4, 5];
    const out = shuffle(list, () => 0.5);
    expect(list).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual(list);
  });

  it("parseOrder は知っている値だけを受け付け、省略はおすすめ順", () => {
    expect(parseOrder(undefined)).toBe("recommended");
    expect(parseOrder(null)).toBe("recommended");
    expect(parseOrder("random")).toBe("random");
    expect(parseOrder("wrong")).toBe("wrong");
    expect(parseOrder("all")).toBeNull();
    expect(parseOrder(1)).toBeNull();
  });
});

describe("summarizeSingle（終了したときの結果。2026-11-29）", () => {
  it("解いた数・正解の数・正答率（四捨五入）", () => {
    expect(summarizeSingle([{ correct: true }, { correct: false }, { correct: true }])).toEqual({ answered: 3, correct: 2, rate: 67 });
  });
  it("1問も解いていなければ、正答率は null", () => {
    expect(summarizeSingle([])).toEqual({ answered: 0, correct: 0, rate: null });
  });
});

describe("parseOrderQuery（URL の ?order= から出し方を読む。2026-11-30）", () => {
  it("知っている出し方を読む", () => {
    expect(parseOrderQuery("?order=wrong")).toBe("wrong");
    expect(parseOrderQuery("?order=unanswered")).toBe("unanswered");
    expect(parseOrderQuery("order=random")).toBe("random"); // 先頭の ? がなくても読める
  });
  it("指定なし・知らない値は、おすすめ順", () => {
    expect(parseOrderQuery("")).toBe("recommended");
    expect(parseOrderQuery("?order=xxx")).toBe("recommended");
    expect(parseOrderQuery("?order=toString")).toBe("recommended");
  });
});

describe("分野をいくつか選ぶ（parseDomainList・pickSingle に一覧を渡す。2026-12-01）", () => {
  it("一覧のどれかの分野に入る問題を選ぶ。空の一覧なら0問", () => {
    expect(pickSingle(pool, [], [2]).ids).toEqual(["q5"]);
    expect(pickSingle(pool, [], [1, 2], 3).ids).toEqual(["q1", "q2", "q3"]);
    expect(pickSingle(pool, [], [1, 2]).counts.total).toBe(5);
    expect(pickSingle(pool, [], []).ids).toEqual([]);
  });

  it("決まった番号の一覧だけを受け付け、同じ番号は1つにまとめて小さい順にする", () => {
    expect(parseDomainList([3, 1, 3])).toEqual([1, 3]);
    expect(parseDomainList([1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4, 5]);
  });

  it("一覧でない・空・長すぎる・知らない番号・文字が混ざっていれば断る（null）", () => {
    expect(parseDomainList(1)).toBeNull();
    expect(parseDomainList(null)).toBeNull();
    expect(parseDomainList([])).toBeNull();
    expect(parseDomainList([1, 1, 1, 1, 1, 1])).toBeNull();
    expect(parseDomainList([1, 6])).toBeNull();
    expect(parseDomainList([0])).toBeNull();
    expect(parseDomainList(["1"])).toBeNull();
    expect(parseDomainList([1.5])).toBeNull();
  });
});

describe("分野ごとの問題の数（countByDomain。2026-12-01）", () => {
  it("分野ごとに数え、1問もない分野は 0", () => {
    expect(countByDomain(pool)).toEqual({ 1: 4, 2: 1, 3: 0, 4: 0, 5: 0 });
  });
});

describe("未解答の問題の順番（2026-12-06。順番どおり／ランダム）", () => {
  // 分野1：u1〜u4 は未解答、w1 は最後に間違えた、c1・c2 は正解（c2 のほうが古い）
  const pool = ["u1", "u2", "u3", "u4", "w1", "c1", "c2"].map((id) => ({ id, domain: 1 as const }));
  const history = [
    { questionId: "w1", correct: false, answeredAt: "2026-12-01T00:00:00Z" },
    { questionId: "c1", correct: true, answeredAt: "2026-12-03T00:00:00Z" },
    { questionId: "c2", correct: true, answeredAt: "2026-12-02T00:00:00Z" },
  ];
  const shuffled = shuffle(["u1", "u2", "u3", "u4"], () => 0);

  it("順番どおり（既定）は ID の順のまま", () => {
    expect(pickSingle(pool, history, null, 10, "unanswered").ids).toEqual(["u1", "u2", "u3", "u4"]);
    expect(pickSingle(pool, history, null, 10, "recommended", false).ids).toEqual(["u1", "u2", "u3", "u4", "w1", "c2", "c1"]);
  });

  it("ランダムは未解答のまとまりの中だけを並べかえ、間違えた → 正解した（古い順）は変わらない", () => {
    expect(shuffled).not.toEqual(["u1", "u2", "u3", "u4"]);
    expect(pickSingle(pool, history, null, 10, "unanswered", true, () => 0).ids).toEqual(shuffled);
    expect(pickSingle(pool, history, null, 10, "recommended", true, () => 0).ids).toEqual([...shuffled, "w1", "c2", "c1"]);
  });

  it("ほかの出し方（ランダム・間違えただけ）では使わない", () => {
    expect(pickSingle(pool, history, null, 10, "wrong", true, () => 0).ids).toEqual(["w1"]);
    expect(pickSingle(pool, history, null, 10, "random", true, () => 0).ids).toEqual(pickSingle(pool, history, null, 10, "random", false, () => 0).ids);
    expect(canShuffleUnanswered("random")).toBe(false);
    expect(canShuffleUnanswered("wrong")).toBe(false);
  });

  it("API に届く値は true・false・省略だけを受け付ける", () => {
    expect(parseShuffle(undefined)).toBe(false);
    expect(parseShuffle(null)).toBe(false);
    expect(parseShuffle(true)).toBe(true);
    expect(parseShuffle(false)).toBe(false);
    expect(parseShuffle("1")).toBeNull();
    expect(parseShuffle(1)).toBeNull();
  });

  it("URL の ?shuffle= は \"1\" のときだけランダム。知らない値・なしは順番どおり", () => {
    expect(parseShuffleQuery("?order=unanswered&shuffle=1")).toBe(true);
    expect(parseShuffleQuery("shuffle=yes")).toBe(false);
    expect(parseShuffleQuery("")).toBe(false);
  });
});
