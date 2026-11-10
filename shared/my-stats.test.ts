/*
  shared/my-stats.ts（マイページの集計と判断）の単体テスト。

  完了条件（08-roadmap.md の M9）：マイページの履歴・苦手分野・間違えた問題・見直し（getReview）が正しく出る
  ここでは、DB や画面に触れない「計算」の部分だけを、細かい場合分けで確かめます。
    - tallyAnswers   … 細かい分野別・難易度別の正答率と、苦手な順の並び
    - wrongQuestions … 間違えた問題の一覧（克服していない → 克服済み、新しい順）
    - reviewPolicy   … 過去の受験の見直しで、どこまで見せるか（無料会員の抜け道がないこと）
    - examCountdown  … 受験日まであと何日か（日本の日付で数える）
    - parseExamDate  … 画面から届いた受験日の確認
    - parseFontScale … 画面から届いた文字の大きさ（%）の確認（M5）
*/
import { describe, expect, it } from "vitest";

import { addDays } from "./date";
import {
  EXAM_DATE_MAX_DAYS,
  examCountdown,
  FONT_SCALE_LIMITS,
  parseExamDate,
  parseFontScale,
  reviewPolicy,
  tallyAnswers,
  wrongQuestions,
} from "./my-stats";
import type { HistoryRow, QuestionMeta } from "./single-mode";

/** テストに使う問題プール（分類とテーマ）。"gone-0001" はプールにない（廃棄した）問題として使う */
const metas: (QuestionMeta & { theme: string })[] = [
  { id: "alg-0001", category: "algorithm", subCategory: "array", difficulty: 1, theme: "配列の合計" },
  { id: "alg-0002", category: "algorithm", subCategory: "sort", difficulty: 2, theme: "バブルソート" },
  { id: "alg-0003", category: "algorithm", subCategory: "array", difficulty: 3, theme: "二次元配列" },
  { id: "sec-0001", category: "security", subCategory: "crypto", difficulty: 2, theme: "公開鍵暗号" },
];

/** 記録を1行作る。日時は「2026年11月 day 日」 */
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

// ---------------------------------------------------------------
// tallyAnswers
// ---------------------------------------------------------------

describe("tallyAnswers（細かい分野別・難易度別の正答率）", () => {
  it("細かい分野別・難易度別に、解いた数・正解の数・正答率を数え、苦手な順（正答率の低い順）に並べる", () => {
    const history = [
      row("alg-0001", true, 1), //  array・難易度1
      row("alg-0001", false, 2), // array・難易度1（同じ問題を2回解いたら、2回と数える）
      row("alg-0003", true, 3), //  array・難易度3
      row("alg-0002", false, 4), // sort・難易度2
      row("sec-0001", true, 5), //  crypto・難易度2
      row("sec-0001", true, 6), //  crypto・難易度2
    ];
    const { bySubCategory, byDifficulty } = tallyAnswers(history, metas);

    expect(bySubCategory).toEqual([
      { key: "sort", total: 1, correct: 0, rate: 0 },
      { key: "array", total: 3, correct: 2, rate: 2 / 3 },
      { key: "crypto", total: 2, correct: 2, rate: 1 },
    ]);
    // 難易度のキーは文字列（"1"・"2"・"3"）
    expect(byDifficulty).toEqual([
      { key: "1", total: 2, correct: 1, rate: 0.5 },
      { key: "2", total: 3, correct: 2, rate: 2 / 3 },
      { key: "3", total: 1, correct: 1, rate: 1 },
    ]);
  });

  it("プールにない問題（廃棄した問題など）の記録は数えない", () => {
    const { bySubCategory, byDifficulty } = tallyAnswers(
      [row("gone-0001", false, 1), row("alg-0002", true, 2)],
      metas,
    );
    expect(bySubCategory).toEqual([{ key: "sort", total: 1, correct: 1, rate: 1 }]);
    expect(byDifficulty).toEqual([{ key: "2", total: 1, correct: 1, rate: 1 }]);
  });

  it("正答率が同じなら、解いた数の多いほう（はっきり苦手なほう）を先にする", () => {
    const history = [
      // array：1/2 ＝ 50%
      row("alg-0001", true, 1),
      row("alg-0001", false, 2),
      // crypto：2/4 ＝ 50%（解いた数が多い）
      row("sec-0001", true, 3),
      row("sec-0001", true, 4),
      row("sec-0001", false, 5),
      row("sec-0001", false, 6),
    ];
    const keys = tallyAnswers(history, metas).bySubCategory.map((s) => s.key);
    expect(keys).toEqual(["crypto", "array"]);
  });

  it("正答率も解いた数も同じなら、キーの順で並べる（毎回同じ並びになるように）", () => {
    const history = [row("sec-0001", false, 1), row("alg-0002", false, 2)];
    const keys = tallyAnswers(history, metas).bySubCategory.map((s) => s.key);
    expect(keys).toEqual(["crypto", "sort"]);
  });

  it("記録がなければ、どちらも空", () => {
    expect(tallyAnswers([], metas)).toEqual({ bySubCategory: [], byDifficulty: [] });
  });
});

// ---------------------------------------------------------------
// wrongQuestions
// ---------------------------------------------------------------

describe("wrongQuestions（間違えた問題の一覧）", () => {
  const history = [
    // alg-0001：2回まちがえ、どちらも克服済み（あとで正解した）。記録の順番がばらばらでも、最後の日を選ぶ
    row("alg-0001", false, 3, true),
    row("alg-0001", false, 1, true),
    row("alg-0001", true, 4),
    // alg-0002：1回まちがえて、まだ克服していない
    row("alg-0002", false, 2),
    // alg-0003：1回目は克服済みだが、そのあとまたまちがえた（克服していない記録が残っている）
    row("alg-0003", false, 1, true),
    row("alg-0003", false, 5),
    // sec-0001：正解だけ → 一覧に出ない
    row("sec-0001", true, 6),
    // gone-0001：プールにない問題 → 一覧に出ない
    row("gone-0001", false, 7),
  ];
  const list = wrongQuestions(history, metas);

  it("克服していない問題 → 克服済みの順。その中では、最後にまちがえた日の新しい順", () => {
    expect(list.map((w) => w.questionId)).toEqual(["alg-0003", "alg-0002", "alg-0001"]);
  });

  it("まちがえた回数・最後にまちがえた日時・分類とテーマが入る", () => {
    expect(list[0]).toEqual({
      questionId: "alg-0003",
      theme: "二次元配列",
      category: "algorithm",
      subCategory: "array",
      difficulty: 3,
      wrongCount: 2,
      lastWrongAt: "2026-11-05T00:00:00.000Z",
      overcome: false,
    });
    const alg1 = list.find((w) => w.questionId === "alg-0001");
    expect(alg1?.wrongCount).toBe(2);
    expect(alg1?.lastWrongAt).toBe("2026-11-03T00:00:00.000Z");
  });

  it("まちがえた記録が「すべて」克服済みのときだけ、克服済みにする", () => {
    const overcome = Object.fromEntries(list.map((w) => [w.questionId, w.overcome]));
    expect(overcome).toEqual({ "alg-0001": true, "alg-0002": false, "alg-0003": false });
  });

  it("正解だけの問題と、プールにない問題は出さない", () => {
    const ids = list.map((w) => w.questionId);
    expect(ids).not.toContain("sec-0001");
    expect(ids).not.toContain("gone-0001");
  });

  it("まちがえた記録がなければ空", () => {
    expect(wrongQuestions([row("alg-0001", true, 1)], metas)).toEqual([]);
  });
});

// ---------------------------------------------------------------
// reviewPolicy
// ---------------------------------------------------------------

describe("reviewPolicy（過去の受験の見直しで、どこまで見せるか）", () => {
  it("有料会員は、どの受験も full（無料・有料のセット、直近かどうかに関係なく）", () => {
    for (const isLatest of [true, false]) {
      for (const setIsFree of [true, false]) {
        expect(reviewPolicy({ premium: true, isLatest, setIsFree })).toBe("full");
      }
    }
  });

  it("無料会員の直近1回：無料セットなら full", () => {
    expect(reviewPolicy({ premium: false, isLatest: true, setIsFree: true })).toBe("full");
  });

  it("無料会員の直近1回：有料セットなら summary（解約したあとに、有料セットの解説を見られる抜け道を作らない）", () => {
    expect(reviewPolicy({ premium: false, isLatest: true, setIsFree: false })).toBe("summary");
  });

  it("無料会員の、直近1回より前の受験は denied（無料セットでも）", () => {
    expect(reviewPolicy({ premium: false, isLatest: false, setIsFree: true })).toBe("denied");
    expect(reviewPolicy({ premium: false, isLatest: false, setIsFree: false })).toBe("denied");
  });
});

// ---------------------------------------------------------------
// examCountdown
// ---------------------------------------------------------------

describe("examCountdown（受験日まであと何日か）", () => {
  // UTC 2026-11-08 23:30 ＝ 日本 2026-11-09 8:30。UTC の日付ではまだ 11月8日
  const now = new Date("2026-11-08T23:30:00Z");

  it("未設定（null・undefined・空文字）なら unset", () => {
    expect(examCountdown(null, now)).toEqual({ kind: "unset" });
    expect(examCountdown(undefined, now)).toEqual({ kind: "unset" });
    expect(examCountdown("", now)).toEqual({ kind: "unset" });
  });

  it("日本の日付で今日なら today（UTC ではまだ前の日でも）", () => {
    expect(examCountdown("2026-11-09", now)).toEqual({ kind: "today" });
  });

  it("日本の日付で過ぎていれば past（UTC の日付では今日でも）", () => {
    expect(examCountdown("2026-11-08", now)).toEqual({ kind: "past" });
    expect(examCountdown("2025-04-20", now)).toEqual({ kind: "past" });
  });

  it("先の日付なら、日本の日付で数えた日数", () => {
    expect(examCountdown("2026-11-10", now)).toEqual({ kind: "days", days: 1 });
    // 月・年をまたぐ：11月の残り21日＋12月31日＋1月31日＋2月28日＋3月31日＋4月18日 ＝ 160日
    expect(examCountdown("2027-04-18", now)).toEqual({ kind: "days", days: 160 });
  });

  it("日本の日付の境目：23:59 まではその日、0:00 になったら次の日として数える", () => {
    // UTC 14:59 ＝ 日本 2026-11-09 23:59
    expect(examCountdown("2026-11-10", new Date("2026-11-09T14:59:00Z"))).toEqual({ kind: "days", days: 1 });
    // UTC 15:00 ＝ 日本 2026-11-10 0:00
    expect(examCountdown("2026-11-10", new Date("2026-11-09T15:00:00Z"))).toEqual({ kind: "today" });
  });
});

// ---------------------------------------------------------------
// parseExamDate
// ---------------------------------------------------------------

describe("parseExamDate（画面から届いた受験日を確かめる）", () => {
  // 日本 2026-11-09 8:30（UTC ではまだ 11月8日）
  const now = new Date("2026-11-08T23:30:00Z");

  it("null・undefined・空文字は「削除」（null を返す）", () => {
    expect(parseExamDate(null, now)).toBeNull();
    expect(parseExamDate(undefined, now)).toBeNull();
    expect(parseExamDate("", now)).toBeNull();
  });

  it("正しい日付はそのまま返す", () => {
    expect(parseExamDate("2027-04-18", now)).toBe("2027-04-18");
    // うるう年の 2月29日
    expect(parseExamDate("2028-02-29", now)).toBe("2028-02-29");
  });

  it("形が違うものは断る（区切りの違い・0 の付け忘れ・時刻つき・前後の空白・数値など）", () => {
    for (const bad of ["2027/04/18", "2027-4-18", "2027-04-18T00:00", " 2027-04-18", "abc", 20270418, {}, true]) {
      expect(() => parseExamDate(bad, now)).toThrow(/形が正しくありません/);
    }
  });

  it("存在しない日付は断る（2月30日・13月・うるう年でない年の 2月29日）", () => {
    for (const bad of ["2027-02-30", "2027-13-01", "2027-02-29", "2027-04-31", "2027-00-10"]) {
      expect(() => parseExamDate(bad, now)).toThrow(/存在しない日付/);
    }
  });

  it("今日より前は断る。日本の日付で数える（UTC の日付では今日の 11月8日も、日本では昨日）", () => {
    expect(() => parseExamDate("2026-11-08", now)).toThrow(/今日より前/);
    expect(() => parseExamDate("2020-01-01", now)).toThrow(/今日より前/);
  });

  it("今日（日本の日付）は受け付ける", () => {
    expect(parseExamDate("2026-11-09", now)).toBe("2026-11-09");
  });

  it("2年（730日）先ちょうどまでは受け付け、その次の日からは断る", () => {
    expect(EXAM_DATE_MAX_DAYS).toBe(730);
    // 2026-11-09 から 730日後は 2028-11-08（2028年はうるう年なので、ちょうど2年後の前の日になる）
    const last = addDays("2026-11-09", EXAM_DATE_MAX_DAYS);
    expect(last).toBe("2028-11-08");
    expect(parseExamDate(last, now)).toBe(last);
    expect(() => parseExamDate("2028-11-09", now)).toThrow(/2年以内/);
  });
});

// ---------------------------------------------------------------
// parseFontScale
// ---------------------------------------------------------------

describe("parseFontScale（画面から届いた文字の大きさを確かめる）", () => {
  it("null・undefined は「削除」（null を返す）", () => {
    expect(parseFontScale(null)).toBeNull();
    expect(parseFontScale(undefined)).toBeNull();
  });

  it("80〜150 の10刻みの整数は、そのまま返す（両端も含む）", () => {
    expect(FONT_SCALE_LIMITS).toEqual({ min: 80, max: 150, step: 10 });
    for (const ok of [80, 90, 100, 110, 120, 130, 140, 150]) {
      expect(parseFontScale(ok)).toBe(ok);
    }
  });

  it("範囲の外・10刻みでない・整数でない値は断る", () => {
    for (const bad of [70, 75, 155, 160, 85, 101, 100.5, 0, -100, NaN, Infinity]) {
      expect(() => parseFontScale(bad)).toThrow(/80〜150 の 10 刻み/);
    }
  });

  it("数でないもの（文字列の \"100\"・真偽値・オブジェクトなど）は断る", () => {
    for (const bad of ["100", "", true, {}, [100]]) {
      expect(() => parseFontScale(bad)).toThrow(/80〜150 の 10 刻み/);
    }
  });
});
