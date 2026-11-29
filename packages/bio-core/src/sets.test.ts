/*
  回の組み方（sets.ts）の単体テスト。
  模擬試験は6つの分野の中問がそろったときだけ作ること、すでにある回は変えないこと、
  見本（下書きを含む回）は公開のスイッチを入れたら出ないこと、を確かめます。
*/
import { describe, expect, test } from "vitest";

import { FIELDS, type FieldId } from "./fields";
import { buildSets, markNumbers, MOCK_TOTAL_POINTS, setQuestionIds, visibleSets, type PoolItem } from "./sets";

/** テスト用の問題 */
const item = (n: number, field: FieldId, over: Partial<PoolItem> = {}): PoolItem => ({
  id: `bio-${String(n).padStart(4, "0")}`,
  field,
  style: "kyotsu",
  status: "reviewed",
  points: FIELDS.find((f) => f.id === field)!.mockPoints,
  marks: 3,
  ...over,
});

/** 6分野の中問を1つずつ（＝模擬試験1回分） */
const oneMock = (start: number) => FIELDS.map((f, i) => item(start + i, f.id));

test("模擬試験の満点は50点（共通テストの生物基礎と同じ）", () => {
  expect(MOCK_TOTAL_POINTS).toBe(50);
});

describe("模擬試験", () => {
  test("6分野がそろうと1回でき、第1問A〜第3問B の順に並ぶ", () => {
    const { sets } = buildSets(oneMock(1));
    const mock = sets.find((s) => s.mode === "mock")!;
    expect(mock).toMatchObject({ id: "bio-kiso-mock-01", minutes: 30, maxPoints: 50, markCount: 18 });
    expect(mock.sections.map((s) => `${s.title}:${s.entries.map((e) => e.label).join("")}`)).toEqual(["第1問:AB", "第2問:AB", "第3問:AB"]);
    expect(setQuestionIds(mock)).toEqual(["bio-0001", "bio-0002", "bio-0003", "bio-0004", "bio-0005", "bio-0006"]);
  });

  test("配点が合わない・short の問題・下書きは模擬試験に入れない（1つ欠けたら作らない）", () => {
    const pool = oneMock(1);
    pool[2] = { ...pool[2], points: 7 };
    expect(buildSets(pool).sets.filter((s) => s.mode === "mock")).toHaveLength(0);
    expect(buildSets(oneMock(1).map((p, i) => (i === 0 ? { ...p, status: "draft" as const } : p))).sets.filter((s) => s.mode === "mock")).toHaveLength(0);
  });

  test("すでにある回は変えず、新しい問題で次の回を作る", () => {
    const first = buildSets(oneMock(101)).sets;
    // あとから ID の小さい問題（bio-0001〜）が増えても、第1回の中身は変わらない
    const pool = [...oneMock(101), ...oneMock(1)];
    const second = buildSets(pool, { previous: first }).sets.filter((s) => s.mode === "mock");
    expect(second.map((s) => s.id)).toEqual(["bio-kiso-mock-01", "bio-kiso-mock-02"]);
    expect(setQuestionIds(second[0])).toEqual(setQuestionIds(first[0]));
  });
});

describe("章別の練習", () => {
  test("解答番号10個までに詰め、足りない最後の回はまだ作らない", () => {
    const pool = [1, 2, 3, 4, 5].map((n) => item(n, 1, { style: "short", marks: 3 }));
    const { sets, warnings } = buildSets(pool);
    const ch = sets.filter((s) => s.mode === "chapter");
    expect(ch.map((s) => [s.id, s.markCount])).toEqual([["bio-kiso-c1-01", 9]]);
    expect(warnings.join()).toMatch(/まだ作りません/);
  });
});

describe("見本（下書き）", () => {
  const drafts = [1, 2, 3].map((n) => item(n, 1, { status: "draft", style: "short", marks: 2 }));
  test("allowDraft なら見本の模擬試験と練習ができ、preview の印が付く", () => {
    const { sets } = buildSets(drafts, { allowDraft: true });
    expect(sets.map((s) => [s.id, s.preview])).toEqual([
      ["bio-kiso-mock-sample", true],
      ["bio-kiso-c1-01", true],
    ]);
    expect(sets[0].sections[0].entries.map((e) => e.label)).toEqual(["A", "B", "C"]);
  });
  test("allowDraft がなければ、下書きの回は作らない", () => {
    expect(buildSets(drafts).sets).toEqual([]);
  });
  test("公開のスイッチを入れると、見本の回は出ない", () => {
    const { sets } = buildSets(drafts, { allowDraft: true });
    expect(visibleSets(sets, false)).toHaveLength(2);
    expect(visibleSets(sets, true)).toHaveLength(0);
  });
  test("見本の回は、前の回の組にあっても作り直す（残さない）", () => {
    const { sets } = buildSets(drafts, { allowDraft: true });
    expect(buildSets(drafts, { previous: sets }).sets).toEqual([]);
  });
});

test("markNumbers：回の中の解答番号の通し番号", () => {
  expect(
    markNumbers([
      { id: "bio-0001", parts: [{ no: 1, marks: 1 }, { no: 2, marks: 2 }] },
      { id: "bio-0002", parts: [{ no: 1, marks: 1 }] },
    ]),
  ).toEqual({ "bio-0001:1:1": 1, "bio-0001:2:1": 2, "bio-0001:2:2": 3, "bio-0002:1:1": 4 });
});
