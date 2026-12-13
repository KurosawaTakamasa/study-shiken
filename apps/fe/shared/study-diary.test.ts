/*
  shared/study-diary.ts（学習日記 M15）の単体テスト。

  docs/spec/08-roadmap.md の M15 の完了条件にある場合分けを確かめます。
    - 日付の境目（日本の 0:00 ＝ UTC の 15:00）
    - 時間 0・1440・1441・-1・小数
    - メモ 1000・1001文字（絵文字を含む）
    - 気分の値
    - 明日・今日・365日前・366日前
    - 全部空なら消す（isEmpty）
    - 月の集計（日ごとの解いた数・正解の数、月の範囲）
    - カレンダーの並び（日曜はじまり・うるう年でない2月・月またぎ）
*/
import { describe, expect, it } from "vitest";

import {
  accuracyPercent,
  calendarWeeks,
  DIARY_MEMO_MAX,
  DIARY_MOOD_LABELS,
  DIARY_MOODS,
  diaryId,
  diaryMonthLimits,
  isDiaryDateSelectable,
  jaWeekday,
  jstDayStartIso,
  monthRange,
  parseDiaryDate,
  parseDiaryInput,
  parseMonth,
  summarizeAnswersByDay,
  toDiaryEntry,
  dailyForExam,
} from "./study-diary";

/** テストの「今」：日本の 2026-11-21（土）の 12:00（UTC では 03:00） */
const NOW = new Date("2026-11-21T03:00:00.000Z");

/** 正しい入力に、一部だけ違う値を入れたものを作る */
function input(over: Record<string, unknown> = {}) {
  return { date: "2026-11-21", minutes: 30, mood: "good", memo: "トレースの練習", ...over };
}

describe("diaryId（日記の id）", () => {
  it("本人の sub と日付を # でつなぐ（1人1日1件）", () => {
    expect(diaryId("sub-a", "2026-11-21")).toBe("sub-a#2026-11-21");
  });
});

describe("parseDiaryDate（日記の日付）", () => {
  it("今日は書ける", () => {
    expect(parseDiaryDate("2026-11-21", NOW)).toBe("2026-11-21");
  });

  it("明日は書けない", () => {
    expect(() => parseDiaryDate("2026-11-22", NOW)).toThrow(/明日より先/);
  });

  it("365日前は書けて、366日前は書けない", () => {
    // 2026-11-21 の365日前は 2025-11-21
    expect(parseDiaryDate("2025-11-21", NOW)).toBe("2025-11-21");
    expect(() => parseDiaryDate("2025-11-20", NOW)).toThrow(/365日前まで/);
  });

  it("形がちがう・存在しない日付は断る", () => {
    for (const bad of [null, undefined, "", "2026/11/21", "2026-1-2", 20261121, "2026-11-21T00:00"]) {
      expect(() => parseDiaryDate(bad, NOW)).toThrow(/形が正しくありません/);
    }
    expect(() => parseDiaryDate("2026-02-30", NOW)).toThrow(/存在しない/);
    expect(() => parseDiaryDate("2026-13-01", NOW)).toThrow(/存在しない/);
  });

  it("日付の境目：UTC 14:59:59.999 はまだ日本の前の日、15:00 で日本の次の日になる", () => {
    // UTC 2026-11-21 14:59:59.999 ＝ 日本 2026-11-21 23:59:59.999 → 今日は 21日、22日は明日
    const before = new Date("2026-11-21T14:59:59.999Z");
    expect(() => parseDiaryDate("2026-11-22", before)).toThrow(/明日より先/);
    // UTC 2026-11-21 15:00 ＝ 日本 2026-11-22 0:00 → 22日が今日になる
    const after = new Date("2026-11-21T15:00:00.000Z");
    expect(parseDiaryDate("2026-11-22", after)).toBe("2026-11-22");
  });
});

describe("parseDiaryInput（日記の入力）", () => {
  it("正しい入力はそのまま返り、空ではない", () => {
    expect(parseDiaryInput(input(), NOW)).toEqual({
      date: "2026-11-21",
      minutes: 30,
      mood: "good",
      memo: "トレースの練習",
      isEmpty: false,
    });
  });

  it("時間：0 と 1440 は受け付け、1441・-1・小数は断る", () => {
    expect(parseDiaryInput(input({ minutes: 0 }), NOW).minutes).toBe(0);
    expect(parseDiaryInput(input({ minutes: 1440 }), NOW).minutes).toBe(1440);
    expect(() => parseDiaryInput(input({ minutes: 1441 }), NOW)).toThrow(/0〜1440分の整数で書けます/);
    expect(() => parseDiaryInput(input({ minutes: -1 }), NOW)).toThrow(/0〜1440分の整数で書けます/);
    expect(() => parseDiaryInput(input({ minutes: 1.5 }), NOW)).toThrow(/小数は使えません/);
    expect(() => parseDiaryInput(input({ minutes: Number.NaN }), NOW)).toThrow(/小数は使えません/);
  });

  it("時間：入力欄の文字（\"45\"）も受け付け、空の文字は null、数でない文字は断る", () => {
    expect(parseDiaryInput(input({ minutes: " 45 " }), NOW).minutes).toBe(45);
    expect(parseDiaryInput(input({ minutes: "" }), NOW).minutes).toBeNull();
    expect(parseDiaryInput(input({ minutes: null }), NOW).minutes).toBeNull();
    expect(() => parseDiaryInput(input({ minutes: "abc" }), NOW)).toThrow(/数字（0〜1440の整数）で書けます/);
    expect(() => parseDiaryInput(input({ minutes: "1e3" }), NOW)).toThrow(/数字（0〜1440の整数）で書けます/);
    expect(() => parseDiaryInput(input({ minutes: "1.5" }), NOW)).toThrow(/小数は使えません/);
    expect(() => parseDiaryInput(input({ minutes: true }), NOW)).toThrow(/数字（0〜1440の整数）で書けます/);
  });

  it("気分：3つの値と空は受け付け、それ以外は断る", () => {
    for (const mood of DIARY_MOODS) expect(parseDiaryInput(input({ mood }), NOW).mood).toBe(mood);
    expect(parseDiaryInput(input({ mood: null }), NOW).mood).toBeNull();
    expect(parseDiaryInput(input({ mood: "" }), NOW).mood).toBeNull();
    for (const bad of ["great", "GOOD", 1]) {
      expect(() => parseDiaryInput(input({ mood: bad }), NOW)).toThrow(/気分/);
    }
  });

  it("気分の画面の文字は、記号と文字の両方を持つ", () => {
    expect(DIARY_MOOD_LABELS).toEqual({ good: "◎ よくできた", normal: "○ ふつう", hard: "△ むずかしかった" });
  });

  it("メモ：1000文字はよく、1001文字は断る（絵文字も1文字と数える）", () => {
    // 🍣 は JavaScript の length では2だが、1文字と数える
    const ok = "🍣".repeat(DIARY_MEMO_MAX);
    expect(parseDiaryInput(input({ memo: ok }), NOW).memo).toBe(ok);
    expect(() => parseDiaryInput(input({ memo: ok + "あ" }), NOW)).toThrow(/1000文字まで/);
  });

  it("メモ：前後の空白を除いて数え、改行は \\n にそろえる", () => {
    // 前後の空白は数えないので、1000文字＋空白でも通る
    const ok = `  \n${"あ".repeat(DIARY_MEMO_MAX)}\n  `;
    expect(parseDiaryInput(input({ memo: ok }), NOW).memo).toBe("あ".repeat(DIARY_MEMO_MAX));
    expect(parseDiaryInput(input({ memo: "1行目\r\n2行目\r3行目" }), NOW).memo).toBe("1行目\n2行目\n3行目");
  });

  it("メモ：空白だけなら null、文字でなければ断る", () => {
    expect(parseDiaryInput(input({ memo: " \n\t " }), NOW).memo).toBeNull();
    expect(() => parseDiaryInput(input({ memo: 123 }), NOW)).toThrow(/メモ/);
  });

  it("メモの <b> などは、そのままの文字として残す（表示するときに React の文字として出すため）", () => {
    expect(parseDiaryInput(input({ memo: "<b>太字</b>" }), NOW).memo).toBe("<b>太字</b>");
  });

  it("時間・気分・メモが全部空なら isEmpty（その日の日記を消す）", () => {
    const r = parseDiaryInput({ date: "2026-11-20", minutes: null, mood: null, memo: "  " }, NOW);
    expect(r).toEqual({ date: "2026-11-20", minutes: null, mood: null, memo: null, isEmpty: true });
    // 送らなかった項目（undefined）も空として扱う
    expect(parseDiaryInput({ date: "2026-11-20" }, NOW).isEmpty).toBe(true);
  });

  it("時間 0分 だけでも空ではない（「0分」と書いたことになる）", () => {
    expect(parseDiaryInput({ date: "2026-11-21", minutes: 0 }, NOW).isEmpty).toBe(false);
  });

  it("日付が範囲の外なら、ほかの項目が正しくても断る", () => {
    expect(() => parseDiaryInput(input({ date: "2026-11-22" }), NOW)).toThrow(/明日より先/);
    expect(() => parseDiaryInput(input({ date: "2025-11-20" }), NOW)).toThrow(/365日前/);
  });

  it("オブジェクトでない入力は、日付がないので断る", () => {
    expect(() => parseDiaryInput(null, NOW)).toThrow(/日付の形/);
    expect(() => parseDiaryInput("x", NOW)).toThrow(/日付の形/);
  });
});

describe("parseMonth・diaryMonthLimits（読む月の範囲）", () => {
  it("今月から、365日前を含む月まで", () => {
    expect(diaryMonthLimits(NOW)).toEqual({ min: "2025-11", max: "2026-11" });
    expect(parseMonth("2026-11", NOW)).toBe("2026-11");
    expect(parseMonth("2025-11", NOW)).toBe("2025-11");
    expect(parseMonth("2026-01", NOW)).toBe("2026-01");
  });

  it("今月より先・範囲より前の月は断る", () => {
    expect(() => parseMonth("2026-12", NOW)).toThrow(/今月より先/);
    expect(() => parseMonth("2025-10", NOW)).toThrow(/365日前/);
  });

  it("形がちがう・13月などは断る", () => {
    for (const bad of [null, "", "2026-1", "2026/11", "2026-11-01", 202611]) {
      expect(() => parseMonth(bad, NOW)).toThrow(/形が正しくありません/);
    }
    expect(() => parseMonth("2026-13", NOW)).toThrow(/存在しない月/);
    expect(() => parseMonth("2026-00", NOW)).toThrow(/存在しない月/);
  });

  it("月の境目も日本の日付で決める（UTC 11/30 15:00 は日本の 12/1）", () => {
    const jstDec1 = new Date("2026-11-30T15:00:00.000Z");
    expect(parseMonth("2026-12", jstDec1)).toBe("2026-12");
    expect(() => parseMonth("2026-12", new Date("2026-11-30T14:59:59.999Z"))).toThrow(/今月より先/);
  });
});

describe("isDiaryDateSelectable（カレンダーで押せる日）", () => {
  it("今日と365日前は押せ、明日と366日前は押せない", () => {
    expect(isDiaryDateSelectable("2026-11-21", NOW)).toBe(true);
    expect(isDiaryDateSelectable("2025-11-21", NOW)).toBe(true);
    expect(isDiaryDateSelectable("2026-11-22", NOW)).toBe(false);
    expect(isDiaryDateSelectable("2025-11-20", NOW)).toBe(false);
  });
});

describe("jstDayStartIso・monthRange（日本の日付の範囲を UTC の時刻に）", () => {
  it("日本の 0:00 は UTC の前の日の 15:00（月・年をまたいでも）", () => {
    expect(jstDayStartIso("2026-11-21")).toBe("2026-11-20T15:00:00.000Z");
    expect(jstDayStartIso("2026-12-01")).toBe("2026-11-30T15:00:00.000Z");
    expect(jstDayStartIso("2027-01-01")).toBe("2026-12-31T15:00:00.000Z");
  });

  it("2026-11 の範囲", () => {
    expect(monthRange("2026-11")).toEqual({
      firstDate: "2026-11-01",
      lastDate: "2026-11-30",
      fromIso: "2026-10-31T15:00:00.000Z",
      toIso: "2026-11-30T15:00:00.000Z",
      lastIso: "2026-11-30T14:59:59.999Z",
    });
  });

  it("12月は次の年の1月1日の前まで、2月は28日まで（2027年はうるう年でない）", () => {
    const dec = monthRange("2026-12");
    expect(dec.lastDate).toBe("2026-12-31");
    expect(dec.toIso).toBe("2026-12-31T15:00:00.000Z");
    expect(monthRange("2027-02").lastDate).toBe("2027-02-28");
    expect(monthRange("2028-02").lastDate).toBe("2028-02-29");
  });
});

describe("試験ごとの内わけ（byExam・dailyForExam。2026-12-14）", () => {
  const rows = [
    { answeredAt: "2026-11-21T01:00:00.000Z", correct: true, exam: "fe" },
    { answeredAt: "2026-11-21T02:00:00.000Z", correct: false, exam: "gk" },
    { answeredAt: "2026-11-21T03:00:00.000Z", correct: true, exam: "gk" },
    { answeredAt: "2026-11-22T01:00:00.000Z", correct: true, exam: "gk" },
  ];

  it("exam があれば、日ごとに試験ごとの数を、解いた数の多い順に作る", () => {
    expect(summarizeAnswersByDay(rows)).toEqual([
      {
        date: "2026-11-21",
        answered: 3,
        correct: 2,
        byExam: [
          { exam: "gk", answered: 2, correct: 1 },
          { exam: "fe", answered: 1, correct: 1 },
        ],
      },
      { date: "2026-11-22", answered: 1, correct: 1, byExam: [{ exam: "gk", answered: 1, correct: 1 }] },
    ]);
  });

  it("dailyForExam は、その試験の数だけにする（解いていない日は入れない）", () => {
    expect(dailyForExam(summarizeAnswersByDay(rows), "fe")).toEqual([{ date: "2026-11-21", answered: 1, correct: 1 }]);
  });

  it("内わけのない記録（前の API）は、そのまま返す", () => {
    const old = [{ date: "2026-11-21", answered: 2, correct: 1 }];
    expect(dailyForExam(old, "fe")).toEqual(old);
  });
});

describe("summarizeAnswersByDay・accuracyPercent（その日に解いた問題）", () => {
  it("日本の日付ごとに、のべ件数と正解の数を数え、日付の順に並べる", () => {
    const rows = [
      // UTC 11/21 14:59:59.999 ＝ 日本 11/21 23:59 → 21日
      { answeredAt: "2026-11-21T14:59:59.999Z", correct: true },
      // UTC 11/21 15:00 ＝ 日本 11/22 0:00 → 22日
      { answeredAt: "2026-11-21T15:00:00.000Z", correct: false },
      // UTC 11/20 16:00 ＝ 日本 11/21 1:00 → 21日
      { answeredAt: "2026-11-20T16:00:00.000Z", correct: false },
      // 同じ問題を2回解いても2件（のべ件数）
      { answeredAt: "2026-11-20T16:00:00.000Z", correct: true },
    ];
    expect(summarizeAnswersByDay(rows)).toEqual([
      { date: "2026-11-21", answered: 3, correct: 2 },
      { date: "2026-11-22", answered: 1, correct: 0 },
    ]);
  });

  it("記録がなければ空、時刻の読めない記録は数えない", () => {
    expect(summarizeAnswersByDay([])).toEqual([]);
    expect(summarizeAnswersByDay([{ answeredAt: "x", correct: true }])).toEqual([]);
  });

  it("正答率は整数の%（四捨五入）、0件は null", () => {
    expect(accuracyPercent({ answered: 4, correct: 3 })).toBe(75);
    expect(accuracyPercent({ answered: 3, correct: 2 })).toBe(67);
    expect(accuracyPercent({ answered: 1, correct: 0 })).toBe(0);
    expect(accuracyPercent({ answered: 0, correct: 0 })).toBeNull();
  });
});

describe("toDiaryEntry（DB の項目 → 画面に返す形）", () => {
  it("要る項目だけを返し、userId などは返さない", () => {
    const item = {
      id: "sub-a#2026-11-21",
      userId: "sub-a",
      date: "2026-11-21",
      minutes: 30,
      mood: "hard",
      memo: "メモ",
      updatedAt: "2026-11-21T03:00:00.000Z",
      __typename: "StudyDiary",
    };
    expect(toDiaryEntry(item)).toEqual({
      date: "2026-11-21",
      minutes: 30,
      mood: "hard",
      memo: "メモ",
      updatedAt: "2026-11-21T03:00:00.000Z",
    });
  });

  it("ない項目・形のおかしい項目は null", () => {
    expect(toDiaryEntry({ date: "2026-11-21", mood: "great", minutes: "30" })).toEqual({
      date: "2026-11-21",
      minutes: null,
      mood: null,
      memo: null,
      updatedAt: "",
    });
  });
});

describe("calendarWeeks・jaWeekday（カレンダー）", () => {
  it("2026-11 は1日が日曜なので、前を空けずに始まり、30日の後ろを空ける", () => {
    const weeks = calendarWeeks("2026-11");
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
      "2026-11-04",
      "2026-11-05",
      "2026-11-06",
      "2026-11-07",
    ]);
    expect(weeks[4]).toEqual(["2026-11-29", "2026-11-30", null, null, null, null, null]);
  });

  it("2027-02 は28日。1日が月曜なので、日曜の枠を1つ空ける", () => {
    const weeks = calendarWeeks("2027-02");
    const days = weeks.flat().filter((d) => d !== null);
    expect(days).toHaveLength(28);
    expect(weeks[0][0]).toBeNull();
    expect(weeks[0][1]).toBe("2027-02-01");
    expect(days.at(-1)).toBe("2027-02-28");
  });

  it("どの週も7日で、ほかの月の日は入らない（月またぎ）", () => {
    for (const month of ["2026-01", "2026-05", "2026-12", "2027-01"]) {
      const weeks = calendarWeeks(month);
      for (const w of weeks) expect(w).toHaveLength(7);
      for (const d of weeks.flat()) if (d !== null) expect(d.startsWith(month)).toBe(true);
    }
  });

  it("曜日", () => {
    expect(jaWeekday("2026-11-21")).toBe("土");
    expect(jaWeekday("2026-11-01")).toBe("日");
    expect(jaWeekday("2027-02-01")).toBe("月");
  });
});
