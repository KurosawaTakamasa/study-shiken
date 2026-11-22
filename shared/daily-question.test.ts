/*
  shared/daily-question.ts（今日のおすすめ問題の選び方）の単体テスト。

  確かめること
    - 範囲の問題：日付ごとに決まった1問、範囲の数の日数のあいだ重ならない、分野が混ざる
    - 苦手分野：正答率の低い分野から、未解答・克服していない問題を選ぶ。候補がなければ次の分野
    - 昨日までの記録で決める（日本の 0 時 ＝ UTC の 15 時が境目）。今日解いても、その日のおすすめは変わらない
    - 記録が10問未満・ゲストは範囲から
    - 今日解いたか（todayResultOf）、ゲストの採点で受け付ける問題（acceptedPoolQuestionIds）
*/
import { describe, expect, it } from "vitest";

import { addDays } from "./date";
import {
  DAILY_MIN_HISTORY,
  acceptedPoolQuestionIds,
  chooseDailyQuestion,
  dailyPool,
  dailyPoolSetIds,
  dayNumber,
  hash32,
  historyBefore,
  pickPoolQuestion,
  pickWeakQuestion,
  todayResultOf,
  weakSubCategories,
} from "./daily-question";
import type { HistoryRow, QuestionMeta } from "./single-mode";
import type { SubCategory } from "./types/question";

/** テスト用の問題の分類を短く書く */
function meta(id: string, subCategory: SubCategory): QuestionMeta {
  const category = id.startsWith("sec") ? "security" : "algorithm";
  return { id, category, subCategory, difficulty: 1 } as QuestionMeta;
}

let rowNo = 0;
/** テスト用の解答の記録を短く書く */
function row(questionId: string, correct: boolean, answeredAt: string, overcome = false): HistoryRow {
  rowNo += 1;
  return { id: `r${rowNo}`, questionId, correct, answeredAt, overcome };
}

// 範囲の問題（60問。アルゴリズム48問・セキュリティ12問のつもり）
const POOL = [
  ...Array.from({ length: 48 }, (_, i) => `alg-${String(i + 1).padStart(4, "0")}`),
  ...Array.from({ length: 12 }, (_, i) => `sec-${String(i + 1).padStart(4, "0")}`),
];

describe("範囲の問題（dailyPoolSetIds・dailyPool・pickPoolQuestion）", () => {
  it("範囲は、ゲストが解ける模擬試験の回（第1〜3回）", () => {
    expect(dailyPoolSetIds()).toEqual(["mock-01", "mock-02", "mock-03"]);
  });

  it("セットの問題を、重なりを除いて ID の順に並べる", () => {
    expect(dailyPool([{ questionIds: ["b", "a"] }, { questionIds: ["a", "c"] }])).toEqual(["a", "b", "c"]);
  });

  it("同じ日なら同じ問題。範囲の数の日数のあいだ、同じ問題は出ない", () => {
    const start = "2026-11-22";
    expect(pickPoolQuestion(POOL, start)).toBe(pickPoolQuestion(POOL, start));
    const ids = Array.from({ length: POOL.length }, (_, i) => pickPoolQuestion(POOL, addDays(start, i)));
    expect(new Set(ids).size).toBe(POOL.length);
    // 次の周は、同じ順番でくり返す
    expect(pickPoolQuestion(POOL, addDays(start, POOL.length))).toBe(ids[0]);
  });

  it("ID の順ではなく混ぜて出す（1周の中で、セキュリティの問題が続けて固まらない）", () => {
    // 60日ぶんを並べ、セキュリティの問題（12問）が出る日の位置を調べる。
    // ID の順のままなら 48〜59 日目に固まるが、混ぜていれば前半（0〜29日目）にも出る
    const days = Array.from({ length: POOL.length }, (_, i) => pickPoolQuestion(POOL, addDays("2026-11-22", i)));
    const firstHalf = days.slice(0, 30).filter((id) => id!.startsWith("sec")).length;
    expect(firstHalf).toBeGreaterThan(0);
    expect(firstHalf).toBeLessThan(12);
  });

  it("範囲が空なら null", () => {
    expect(pickPoolQuestion([], "2026-11-22")).toBeNull();
  });

  it("日付の通し番号は1日ごとに1つ進む（月・年をまたいでも）", () => {
    expect(dayNumber("1970-01-02")).toBe(1);
    expect(dayNumber("2027-01-01") - dayNumber("2026-12-31")).toBe(1);
    expect(dayNumber("2028-03-01") - dayNumber("2028-02-28")).toBe(2); // 2028年はうるう年
  });

  it("hash32 は同じ文字列なら同じ数、0 以上の整数。最後の1文字の違いでも上の桁まで変わる", () => {
    // 上の8ビット（>>> 24）が違えば、並べたときに離れた位置になる
    expect(hash32("alg-0001") >>> 24).not.toBe(hash32("alg-0002") >>> 24);
    expect(hash32("alg-0001")).toBe(hash32("alg-0001"));
    expect(hash32("alg-0001")).not.toBe(hash32("alg-0002"));
    expect(Number.isInteger(hash32("😀日本"))).toBe(true);
    expect(hash32("")).toBeGreaterThanOrEqual(0);
  });
});

describe("historyBefore（昨日までの記録）", () => {
  it("日本の 0 時（UTC の 15 時）が境目", () => {
    const rows = [
      row("alg-0001", true, "2026-11-21T14:59:59.999Z"), // 日本の 11-21 23:59:59
      row("alg-0002", true, "2026-11-21T15:00:00.000Z"), // 日本の 11-22 0:00:00
    ];
    expect(historyBefore(rows, "2026-11-22").map((r) => r.questionId)).toEqual(["alg-0001"]);
  });
});

describe("weakSubCategories（正答率の低い順）", () => {
  const metas = [meta("alg-0001", "array"), meta("alg-0002", "array"), meta("alg-0003", "recursion"), meta("sec-0001", "auth")];

  it("正答率の低い順。同じなら解いた数の多い順", () => {
    const rows = [
      row("alg-0001", true, "2026-11-01T00:00:00Z"),
      row("alg-0002", false, "2026-11-01T00:00:00Z"), // array：1/2
      row("alg-0003", false, "2026-11-01T00:00:00Z"), // recursion：0/1
      row("sec-0001", false, "2026-11-01T00:00:00Z"),
      row("sec-0001", true, "2026-11-02T00:00:00Z"), // auth：1/2
    ];
    // array と auth はどちらも 1/2・2問 → 名前の順
    expect(weakSubCategories(rows, metas)).toEqual(["recursion", "array", "auth"]);
  });

  it("プールにない問題の記録は数えない", () => {
    expect(weakSubCategories([row("alg-9999", false, "2026-11-01T00:00:00Z")], metas)).toEqual([]);
  });
});

describe("pickWeakQuestion（苦手分野から選ぶ）", () => {
  const metas = [
    meta("alg-0001", "recursion"),
    meta("alg-0002", "recursion"),
    meta("alg-0003", "recursion"),
    meta("alg-0010", "array"),
    meta("alg-0011", "array"),
  ];

  it("いちばん苦手な分野の、未解答か克服していない問題から選ぶ（正解した問題は選ばない）", () => {
    const rows = [
      row("alg-0001", false, "2026-11-01T00:00:00Z"), // recursion：克服していない
      row("alg-0002", true, "2026-11-01T00:00:00Z"), //  recursion：正解
      row("alg-0010", true, "2026-11-01T00:00:00Z"), //  array：1/1
    ];
    const pick = pickWeakQuestion(rows, metas, "user-a#2026-11-22");
    expect(pick?.reason).toBe("weak");
    expect(pick?.subCategory).toBe("recursion");
    expect(["alg-0001", "alg-0003"]).toContain(pick?.questionId);
  });

  it("克服済みにした問題は、まちがえたことがあっても選ばない", () => {
    const rows = [
      row("alg-0001", false, "2026-11-01T00:00:00Z", true),
      row("alg-0001", true, "2026-11-02T00:00:00Z"),
      row("alg-0002", false, "2026-11-01T00:00:00Z", true),
      row("alg-0002", true, "2026-11-02T00:00:00Z"),
      row("alg-0003", false, "2026-11-01T00:00:00Z", true),
      row("alg-0003", true, "2026-11-02T00:00:00Z"), // recursion：3/6 で候補なし
      row("alg-0010", true, "2026-11-01T00:00:00Z"), //  array：1/1、alg-0011 は未解答
    ];
    expect(pickWeakQuestion(rows, metas, "user-a#2026-11-22")).toEqual({
      questionId: "alg-0011",
      reason: "weak",
      subCategory: "array",
    });
  });

  it("どの分野にも候補がなければ null", () => {
    const rows = metas.map((m) => row(m.id, true, "2026-11-01T00:00:00Z"));
    expect(pickWeakQuestion(rows, metas, "user-a#2026-11-22")).toBeNull();
  });

  it("同じ人・同じ日なら同じ問題。人や日が変わると、候補の中で選ぶ問題が変わりうる", () => {
    const rows = [row("alg-0001", false, "2026-11-01T00:00:00Z")];
    const many = Array.from({ length: 30 }, (_, i) => meta(`alg-${String(i + 100)}`, "recursion")).concat(metas);
    const a = pickWeakQuestion(rows, many, "user-a#2026-11-22");
    expect(pickWeakQuestion(rows, many, "user-a#2026-11-22")).toEqual(a);
    const others = new Set(
      Array.from({ length: 10 }, (_, i) => pickWeakQuestion(rows, many, `user-a#${addDays("2026-11-22", i)}`)?.questionId),
    );
    expect(others.size).toBeGreaterThan(1);
  });
});

describe("chooseDailyQuestion（決まりをまとめたもの）", () => {
  const metas = [...POOL.map((id) => meta(id, id.startsWith("sec") ? "auth" : "array")), meta("alg-0100", "recursion")];
  const today = "2026-11-22";

  /** 昨日までに n 問を解いた記録（array の問題をすべて正解、recursion の alg-0100 だけ不正解） */
  function historyOf(n: number): HistoryRow[] {
    return [
      row("alg-0100", false, "2026-11-20T00:00:00Z"),
      ...POOL.slice(0, n - 1).map((id) => row(id, true, "2026-11-20T00:00:00Z")),
    ];
  }

  it("ゲストは範囲から（その日の範囲の問題と同じ）", () => {
    expect(chooseDailyQuestion({ today, sub: null, history: [], metas: [], pool: POOL })).toEqual({
      questionId: pickPoolQuestion(POOL, today),
      reason: "daily",
      subCategory: null,
    });
  });

  it(`昨日までの記録が ${DAILY_MIN_HISTORY} 問未満なら範囲から、${DAILY_MIN_HISTORY} 問以上なら苦手分野から`, () => {
    const few = chooseDailyQuestion({ today, sub: "u", history: historyOf(DAILY_MIN_HISTORY - 1), metas, pool: POOL });
    expect(few?.reason).toBe("daily");
    const enough = chooseDailyQuestion({ today, sub: "u", history: historyOf(DAILY_MIN_HISTORY), metas, pool: POOL });
    expect(enough).toEqual({ questionId: "alg-0100", reason: "weak", subCategory: "recursion" });
  });

  it("今日の記録は数えない（今日たくさん解いても、今日は範囲から）", () => {
    const todays = POOL.slice(0, 20).map((id) => row(id, false, "2026-11-22T01:00:00Z"));
    expect(chooseDailyQuestion({ today, sub: "u", history: todays, metas, pool: POOL })?.reason).toBe("daily");
  });

  it("今日解いて正解しても、その日のおすすめは変わらない", () => {
    const before = historyOf(DAILY_MIN_HISTORY);
    const first = chooseDailyQuestion({ today, sub: "u", history: before, metas, pool: POOL });
    const after = [...before, row(first!.questionId, true, "2026-11-22T03:00:00Z")];
    expect(chooseDailyQuestion({ today, sub: "u", history: after, metas, pool: POOL })).toEqual(first);
  });

  it("苦手分野に候補が1つもなければ、範囲から", () => {
    const allCorrect = metas.map((m) => row(m.id, true, "2026-11-20T00:00:00Z"));
    expect(chooseDailyQuestion({ today, sub: "u", history: allCorrect, metas, pool: POOL })?.reason).toBe("daily");
  });

  it("範囲も空で選べなければ null", () => {
    expect(chooseDailyQuestion({ today, sub: null, history: [], metas: [], pool: [] })).toBeNull();
  });
});

describe("todayResultOf（今日すでに解いたか）", () => {
  it("今日の記録のうち、いちばん新しいものの正誤。昨日の記録は見ない", () => {
    const rows = [
      row("alg-0001", true, "2026-11-21T14:00:00Z"), // 日本の 11-21
      row("alg-0001", false, "2026-11-21T16:00:00Z"), // 日本の 11-22 1:00
      row("alg-0001", true, "2026-11-22T02:00:00Z"), // 日本の 11-22 11:00
    ];
    expect(todayResultOf(rows, "alg-0001", "2026-11-22")).toEqual({ correct: true });
    expect(todayResultOf(rows.slice(0, 1), "alg-0001", "2026-11-22")).toBeNull();
    expect(todayResultOf(rows, "alg-0002", "2026-11-22")).toBeNull();
  });
});

describe("acceptedPoolQuestionIds（ゲストの採点で受け付ける問題）", () => {
  it("今日と昨日の範囲の問題だけ", () => {
    const ids = acceptedPoolQuestionIds(POOL, "2026-11-22", "2026-11-21");
    expect(ids).toEqual(new Set([pickPoolQuestion(POOL, "2026-11-22"), pickPoolQuestion(POOL, "2026-11-21")]));
    expect(ids.has(pickPoolQuestion(POOL, "2026-11-20")!)).toBe(false);
  });

  it("範囲が空なら、何も受け付けない", () => {
    expect(acceptedPoolQuestionIds([], "2026-11-22", "2026-11-21").size).toBe(0);
  });
});
