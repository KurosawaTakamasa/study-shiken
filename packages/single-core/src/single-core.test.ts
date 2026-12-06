/*
  1問ずつの共通のしくみ（record.ts・orders.ts・stats.ts）の単体テスト。
  情報Ⅰ（apps/joho1）・生物（apps/bio）の npm run test から、一緒に動かします（各アプリの vitest.config.ts）。
*/
import { describe, expect, test } from "vitest";

import { canShuffleUnanswered, orderLabel, parseOrder, parseShuffle, pickSingle, shuffle } from "./orders";
import { addAttempt, lastResults, MAX_ATTEMPTS, parseAttempts, type SingleAttempt } from "./record";
import { rateOf, recordStats, summarizeSession } from "./stats";

/** 記録1件を作る（日時は 2026-11-30 の「日」だけを変える） */
const at = (day: number) => `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`;
const a = (id: string, correct: boolean, day: number): SingleAttempt => ({ id, correct, at: at(day) });

describe("記録の形（record.ts）", () => {
  test("正しい形だけを読み、余計な項目は捨てる", () => {
    const raw = JSON.stringify([
      a("q1", true, 1),
      { id: "q2", correct: "yes", at: at(1) }, //     correct が真偽値でない
      { id: "q3", correct: false }, //               日時がない
      { id: "q4", correct: false, at: "きのう" }, //  日時として読めない
      { id: "", correct: true, at: at(1) }, //        ID が空
      { ...a("q5", false, 2), name: "山田" }, //      余計な項目（残さない）
      null,
    ]);
    expect(parseAttempts(raw)).toEqual([a("q1", true, 1), a("q5", false, 2)]);
  });

  test("壊れた文字・配列でないもの・なしは、記録なし", () => {
    expect(parseAttempts(null)).toEqual([]);
    expect(parseAttempts("{")).toEqual([]);
    expect(parseAttempts('{"id":"q1"}')).toEqual([]);
  });

  test("足すと後ろに入り、上限を超えたら古いものから消える", () => {
    const list = Array.from({ length: MAX_ATTEMPTS }, (_, i) => a(`q${i}`, true, 1));
    const next = addAttempt(list, a("new", false, 2));
    expect(next).toHaveLength(MAX_ATTEMPTS);
    expect(next[0].id).toBe("q1"); // いちばん古い q0 が消えた
    expect(next.at(-1)!.id).toBe("new");
    expect(list).toHaveLength(MAX_ATTEMPTS); // 元の並びは変えない
  });

  test("問題ごとの最後の記録は、並び順でなく日時で決まる", () => {
    const last = lastResults([a("q1", false, 3), a("q1", true, 1), a("q2", true, 2)]);
    expect(last.get("q1")).toEqual({ correct: false, at: at(3) });
    expect(last.get("q2")?.correct).toBe(true);
  });
});

describe("出し方（orders.ts）", () => {
  const pool = [
    { id: "q4", group: 2 },
    { id: "q1", group: 1 },
    { id: "q2", group: 1 },
    { id: "q3", group: 1 },
    { id: "q5", group: 2 },
  ];
  // q1：最後は正解（3日）、q2：最後は不正解（正解のあと間違えた）、q3：正解（1日。q1 より古い）、q4・q5：未解答
  const attempts = [a("q1", true, 3), a("q2", true, 1), a("q2", false, 2), a("q3", true, 1)];

  test("知らない出し方・なしは、おすすめ順", () => {
    expect(parseOrder("wrong")).toBe("wrong");
    expect(parseOrder("all")).toBe("recommended");
    expect(parseOrder(null)).toBe("recommended");
  });

  test("おすすめ順：未解答 → 間違えた → 正解した（古く解いた順）", () => {
    const r = pickSingle(pool, attempts, null);
    expect(r.ids).toEqual(["q4", "q5", "q2", "q3", "q1"]);
    expect(r.counts).toEqual({ total: 5, unanswered: 2, wrong: 1, correct: 2 });
  });

  test("範囲を分野で絞る", () => {
    expect(pickSingle(pool, attempts, 1).ids).toEqual(["q2", "q3", "q1"]);
    expect(pickSingle(pool, attempts, 2, "wrong").ids).toEqual([]);
  });

  test("未解答だけ・間違えただけ", () => {
    expect(pickSingle(pool, attempts, null, "unanswered").ids).toEqual(["q4", "q5"]);
    expect(pickSingle(pool, attempts, null, "wrong").ids).toEqual(["q2"]);
  });

  test("後で正解した問題は、間違えた問題から外れる", () => {
    expect(pickSingle(pool, [...attempts, a("q2", true, 4)], null, "wrong").ids).toEqual([]);
  });

  test("ランダム：範囲の問題がすべて1回ずつ入る（決まった乱数なら、決まった並び）", () => {
    const r = pickSingle(pool, attempts, null, "random", false, () => 0);
    expect([...r.ids].sort()).toEqual(["q1", "q2", "q3", "q4", "q5"]);
    expect(r.ids).toEqual(shuffle(["q1", "q2", "q3", "q4", "q5"], () => 0));
  });

  // 未解答の問題の順番（2026-12-06）。() => 0 を渡すと、shuffle は決まった並びになる（手で追える）
  test("未解答の問題の順番：順番どおり（既定）は ID の順のまま", () => {
    expect(pickSingle(pool, attempts, null, "unanswered", false).ids).toEqual(["q4", "q5"]);
    expect(pickSingle(pool, attempts, null, "recommended").ids).toEqual(["q4", "q5", "q2", "q3", "q1"]);
  });

  test("未解答の問題の順番：ランダムは、未解答のまとまりの中だけを並べかえる", () => {
    const many = ["u1", "u2", "u3", "u4"].map((id) => ({ id, group: 1 }));
    const pool2 = [...pool, ...many];
    const unansweredIds = ["q4", "q5", "u1", "u2", "u3", "u4"];
    const shuffled = shuffle(unansweredIds, () => 0);
    expect(shuffled).not.toEqual(unansweredIds); // 並べかえが起きていることを先に確かめる
    expect(pickSingle(pool2, attempts, null, "unanswered", true, () => 0).ids).toEqual(shuffled);
    // おすすめ順：先頭の未解答だけが並べかわり、そのあとの「間違えた → 正解した（古い順）」は変わらない
    expect(pickSingle(pool2, attempts, null, "recommended", true, () => 0).ids).toEqual([...shuffled, "q2", "q3", "q1"]);
    // 内訳の数は変わらない
    expect(pickSingle(pool2, attempts, null, "recommended", true, () => 0).counts).toEqual(pickSingle(pool2, attempts, null).counts);
  });

  test("未解答の問題の順番は、ほかの出し方（ランダム・間違えただけ）では使わない", () => {
    expect(pickSingle(pool, attempts, null, "wrong", true, () => 0).ids).toEqual(["q2"]);
    expect(pickSingle(pool, attempts, null, "random", true, () => 0).ids).toEqual(pickSingle(pool, attempts, null, "random", false, () => 0).ids);
    expect(canShuffleUnanswered("recommended")).toBe(true);
    expect(canShuffleUnanswered("unanswered")).toBe(true);
    expect(canShuffleUnanswered("random")).toBe(false);
    expect(canShuffleUnanswered("wrong")).toBe(false);
  });

  test("URL の ?shuffle= は \"1\" のときだけランダム。知らない値・なしは順番どおり", () => {
    expect(parseShuffle("1")).toBe(true);
    expect(parseShuffle("0")).toBe(false);
    expect(parseShuffle("true")).toBe(false);
    expect(parseShuffle("")).toBe(false);
    expect(parseShuffle(null)).toBe(false);
  });

  test("出し方の名前：ランダムにしたときだけ、選べる出し方の名前に「未解答の問題はランダム」を足す", () => {
    expect(orderLabel("unanswered")).toBe("未解答の問題だけ");
    expect(orderLabel("unanswered", true)).toBe("未解答の問題だけ・未解答の問題はランダム");
    expect(orderLabel("wrong", true)).toBe("間違えた問題だけ");
  });

  test("グループが文字でも使える", () => {
    expect(pickSingle([{ id: "x", group: "a" }, { id: "y", group: "b" }], [], "b").ids).toEqual(["y"]);
  });

  test("グループを配列で渡すと、そのどれかに入る問題を出す（空の配列なら0問）", () => {
    const pool3 = [
      { id: "x", group: "a" },
      { id: "y", group: "b" },
      { id: "z", group: "c" },
    ];
    expect(pickSingle(pool3, [], ["a", "c"]).ids).toEqual(["x", "z"]);
    expect(pickSingle(pool3, [], ["a", "c"]).counts.total).toBe(2);
    expect(pickSingle(pool3, [], []).ids).toEqual([]);
  });
});

describe("集計（stats.ts）", () => {
  const catalog = [
    { id: "q1", group: 1, title: "問題1" },
    { id: "q2", group: 1, title: "問題2" },
    { id: "q3", group: 2, title: "問題3" },
    { id: "q4", group: 3, title: "問題4" },
  ];

  test("正答率は四捨五入した整数。解いていなければ null", () => {
    expect(rateOf(2, 3)).toBe(67);
    expect(rateOf(0, 0)).toBeNull();
    expect(summarizeSession([{ correct: true }, { correct: false }])).toEqual({ answered: 2, correct: 1, rate: 50 });
    expect(summarizeSession([]).rate).toBeNull();
  });

  test("のべの数・種類の数・総数・分野別・間違えた問題（最後が不正解のものだけ、新しい順）", () => {
    const s = recordStats(
      [
        a("q1", false, 1),
        a("q1", true, 2), //   後で正解したので、間違えた問題から消える
        a("q2", false, 3),
        a("q3", false, 4),
        a("q3", true, 5),
        a("q3", false, 6), //  最後が不正解
        a("gone", false, 7), // 出してよい問題にない（外した問題）ので数えない
      ],
      catalog,
      [1, 2, 3],
    );
    expect(s.answered).toBe(6);
    expect(s.correct).toBe(2);
    expect(s.rate).toBe(33);
    expect(s.solved).toBe(3);
    expect(s.total).toBe(4);
    expect(s.byGroup).toEqual([
      { group: 1, answered: 3, correct: 1, rate: 33 },
      { group: 2, answered: 3, correct: 1, rate: 33 },
      { group: 3, answered: 0, correct: 0, rate: null },
    ]);
    expect(s.wrong).toEqual([
      { id: "q3", title: "問題3", group: 2, at: at(6) },
      { id: "q2", title: "問題2", group: 1, at: at(3) },
    ]);
  });

  test("記録がなければ、すべて0と空", () => {
    const s = recordStats([], catalog, [1, 2]);
    expect(s).toMatchObject({ answered: 0, correct: 0, rate: null, solved: 0, total: 4, wrong: [] });
  });
});
