/*
  ================================================================
  学習日記（M15）の、純粋な関数と型 ── docs/spec/03-features.md 11章
  ================================================================
  学習日記の「入力の検査」「日本の日付の範囲」「日ごとの集計」「カレンダーの並び」をまとめています。
  DB にも画面にも触れない純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）だけを置くのは、
    - Lambda（saveStudyDiary・getStudyDiary）と画面の両方から、同じ決まりで使えるようにするため
      （画面で「保存できる」と言ったのに、サーバーで断られる、というずれをなくす）
    - Vitest の単体テストで、決まった入力に対する答えを確かめられるようにするため（study-diary.test.ts）
  です。

  ■ 日付はいつも「日本の日付」（Asia/Tokyo）
    日記の日付も、その日に解いた問題の数え方も、連続学習日数（M11）と同じく shared/date.ts の jstDate で決めます。
    日本の 0:00 は、UTC（世界の標準時。Lambda の時計）では前の日の 15:00 です。

  ■ 入力の検査は、画面とサーバーの両方で行う（セキュリティ）
    API は画面を通さずに直接呼ぶこともできるので、画面で検査しただけでは、範囲の外の値（マイナスの時間、
    とても長いメモなど）を保存されてしまいます。そこで Lambda saveStudyDiary でも、必ず parseDiaryInput を通します。

  ■ 中身
    定数・型        … DIARY_MINUTES_MAX など、DiaryEntry・StudyDiaryMonth など
    diaryId         … 日記の id（"<sub>#<日付>"）を作る
    parseDiaryDate  … 日記の日付を確かめる（今日から365日前まで）
    parseDiaryInput … 日記の入力（日付・時間・気分・メモ）をまとめて確かめる
    parseMonth      … 読む月（"YYYY-MM"）を確かめる
    diaryMonthLimits・isDiaryDateSelectable … カレンダーで選べる月・日の範囲（画面向け）
    jstDayStartIso・monthRange … 日本の日付の範囲を、UTC の時刻（ISO 形式）に直す
    summarizeAnswersByDay・accuracyPercent … その日に解いた問題の数・正答率
    toDiaryEntry    … DB の項目を、画面に返す形（DiaryEntry）に直す
    calendarWeeks・jaWeekday … カレンダーの並び（日曜はじまり）と曜日
*/

import { addDays, jstDate } from "./date";
import { countChars } from "./feedback";

// ---------------------------------------------------------------
// 定数と型
// ---------------------------------------------------------------

/** 勉強した時間（分）の上限。1440分＝24時間（1日にそれより長くは勉強できないため） */
export const DIARY_MINUTES_MAX = 1440;

/** メモの最大の文字数（前後の空白を除いて数える。絵文字も1文字） */
export const DIARY_MEMO_MAX = 1000;

/** さかのぼって書ける日数（今日から365日前まで。03-features.md 11-6 の D1） */
export const DIARY_PAST_DAYS_MAX = 365;

/**
 * 気分・手ごたえの値。DB と API ではこの英語の値で持ち、画面では DIARY_MOOD_LABELS の文字で出します。
 * `as const` ＝ ただの string[] ではなく、書いたとおりの3つの文字列の型として扱う指定。
 */
export const DIARY_MOODS = ["good", "normal", "hard"] as const;

/** 気分・手ごたえ（"good" | "normal" | "hard"） */
export type DiaryMood = (typeof DIARY_MOODS)[number];

/**
 * 気分の、画面に出す文字。色だけで区別せず、記号（◎○△）と文字を添えます
 * （色の見分けにくい人にも伝わるように。CLAUDE.md・kamokub-dev スキルの決まり）。
 * Record<DiaryMood, string> ＝「3つの気分それぞれに、文字が1つずつある」という型。1つ書き忘れると型チェックで気づけます。
 */
export const DIARY_MOOD_LABELS: Record<DiaryMood, string> = {
  good: "◎ よくできた",
  normal: "○ ふつう",
  hard: "△ むずかしかった",
};

/** 1日分の日記（画面に返す形）。書いていない項目は null */
export type DiaryEntry = {
  /** 日本の日付 "YYYY-MM-DD" */
  date: string;
  /** 勉強した時間（分。0〜1440） */
  minutes: number | null;
  mood: DiaryMood | null;
  /** メモ（改行は \n。前後の空白は除いてある） */
  memo: string | null;
  /** 最後に保存した時刻（ISO 形式） */
  updatedAt: string;
};

/** その日に解いた問題の数と、正解の数（AnswerHistory から求める。日記には写さない） */
export type DailyAnswers = {
  /** 日本の日付 "YYYY-MM-DD" */
  date: string;
  /** 解いた問題の、のべ件数（同じ問題を2回解いたら2） */
  answered: number;
  /** そのうち正解だった件数 */
  correct: number;
  /**
   * 試験ごとの内わけ（2026-12-14 開発者の依頼「解いた数は試験ごとに」）。解いた数の多い順。
   * exam は "fe"・"aif"・"clf"・"saa"・"aib"・"sc"・"gk"。前の API は返さないので、ない（undefined）こともある。
   */
  byExam?: ExamAnswers[];
};

/** 1日のうち、試験1つ分の解いた数と正解の数 */
export type ExamAnswers = { exam: string; answered: number; correct: number };

/** getStudyDiary が返す、1か月分の日記と、日ごとの解いた問題の記録 */
export type StudyDiaryMonth = {
  /** "YYYY-MM" */
  month: string;
  /** その月の日記（日付の順。書いていない日はない） */
  entries: DiaryEntry[];
  /** その月の、問題を解いた日ごとの記録（日付の順。解いていない日はない） */
  daily: DailyAnswers[];
};

/** parseDiaryInput で確かめたあとの値 */
export type DiaryInput = {
  date: string;
  minutes: number | null;
  mood: DiaryMood | null;
  memo: string | null;
  /** 時間・気分・メモが全部空か（全部空なら、その日の日記を消す。03-features.md 11-6 の D2） */
  isEmpty: boolean;
};

// ---------------------------------------------------------------
// id と日付
// ---------------------------------------------------------------

/**
 * 日記の id を作る。1人1日1件にするため、本人（sub）と日付を id に入れます
 * （同じ日にもう一度保存すると、同じ id を上書きする。評価 Rating の "<sub>#<問題ID>" と同じ作り方）。
 *
 * @param sub 本人の sub（Lambda がログイン情報から取り出したもの）
 * @param date 日本の日付 "YYYY-MM-DD"
 * @returns 例："abcd-1234#2026-11-21"
 */
export function diaryId(sub: string, date: string): string {
  return `${sub}#${date}`;
}

/**
 * "YYYY-MM-DD" の形で、しかも本当にある日付かを確かめる。
 * 2027-02-30 のような日付は、Date に直すと 3月2日 になってしまうので、
 * 「Date に直して、もう一度文字にしたときに同じに戻るか」で確かめます（shared/my-stats.ts の parseExamDate と同じ書き方）。
 *
 * @returns 正しい日付なら true
 */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === value;
}

/**
 * 日記の日付を確かめる。書けるのは「今日」から「365日前」までの日（日本の日付）。
 *
 * @param value 画面から届いた値
 * @param now 今の時刻（テストで決まった時刻を渡せるように、引数で受け取る）
 * @returns 確かめた日付 "YYYY-MM-DD"
 * @throws 形がちがう・存在しない日付・明日より先・366日以上前なら、エラー（画面に出せる日本語のメッセージ）
 */
export function parseDiaryDate(value: unknown, now: Date): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("日付の形が正しくありません（例：2026-11-21）");
  }
  if (!isRealDate(value)) throw new Error("存在しない日付です");
  const today = jstDate(now);
  // "YYYY-MM-DD" は文字の大小がそのまま日付の前後になるので、文字のまま比べられる
  if (value > today) throw new Error("明日より先の日記は書けません");
  if (value < addDays(today, -DIARY_PAST_DAYS_MAX)) throw new Error("日記を書けるのは、365日前までです");
  return value;
}

// ---------------------------------------------------------------
// 入力の検査
// ---------------------------------------------------------------

/*
  時間が数字として読めないときの文。画面の入力欄（DiaryEditor）でも同じ文を出すので、名前を付けて書き出しています。
  エラーの文は、docs/design/guidelines.md の「命令口調にしない（〜してください より 〜できます）」に合わせています。
*/
export const MINUTES_NOT_NUMBER = `勉強した時間は、数字（0〜${DIARY_MINUTES_MAX}の整数）で書けます`;

/**
 * 勉強した時間（分）を確かめる。
 * 画面の入力欄の値は文字で届くことがあるので、数字だけの文字も受け付けます（AppSync からは数で届く）。
 *
 * @returns 0〜1440 の整数。空（null・undefined・空文字）なら null
 * @throws 数でない・整数でない・範囲の外なら、エラー
 */
function parseMinutes(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  let n: number;
  if (typeof value === "number") {
    n = value;
  } else if (typeof value === "string") {
    const s = value.trim();
    if (s === "") return null;
    // "30" "1.5" "-1" のような数の形だけを数に直す（"1e3" や "0x10" などは断る）
    if (!/^[+-]?\d+(\.\d+)?$/.test(s)) throw new Error(MINUTES_NOT_NUMBER);
    n = Number(s);
  } else {
    throw new Error(MINUTES_NOT_NUMBER);
  }
  // Number.isInteger は、NaN・Infinity・小数のときに false になる
  if (!Number.isInteger(n)) throw new Error(`勉強した時間は、分の整数（0〜${DIARY_MINUTES_MAX}）で書けます。小数は使えません`);
  if (n < 0 || n > DIARY_MINUTES_MAX) throw new Error(`勉強した時間は、0〜${DIARY_MINUTES_MAX}分の整数で書けます`);
  return n;
}

/**
 * 気分を確かめる。
 *
 * @returns 3つの値のどれか。空（null・undefined・空文字）なら null
 * @throws それ以外の値ならエラー
 */
function parseMood(value: unknown): DiaryMood | null {
  if (value === null || value === undefined || value === "") return null;
  // includes に渡すため、いったん readonly string[] として見る（DIARY_MOODS の型は3つの文字列だけなので）
  if (typeof value === "string" && (DIARY_MOODS as readonly string[]).includes(value)) return value as DiaryMood;
  throw new Error("気分（手ごたえ）は、「よくできた」「ふつう」「むずかしかった」の3つから選べます");
}

/**
 * メモを確かめて整える。
 *   - 改行を \n にそろえる（Windows の \r\n、古い Mac の \r を \n に）。
 *     そろえないと、同じ見た目のメモでも文字数の数え方が環境でずれるため
 *   - 前後の空白・改行を除く
 *   - 空なら null、1000文字を超えたらエラー（文字数は countChars で数える。絵文字も1文字）
 *
 * @returns 整えたメモ。空なら null
 */
function parseMemo(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new Error("メモの形が正しくありません");
  const memo = value.replace(/\r\n?/g, "\n").trim();
  if (memo === "") return null;
  if (countChars(memo) > DIARY_MEMO_MAX) throw new Error(`メモは${DIARY_MEMO_MAX}文字までです`);
  return memo;
}

/**
 * 日記の入力をまとめて確かめる。Lambda saveStudyDiary と、画面の「保存する」の前の両方で使います。
 * 1つでも範囲の外があればエラーにします（サーバーでは、このとき何も保存しない）。
 *
 * 時間・気分・メモは「いつも全部送る」決まりです（その日の日記を丸ごと置き換えるため）。
 * AppSync は、送らなかった引数も null として Lambda に届けるので、
 * 「送らなかった」と「空にした」を区別できないためです（amplify/data/resource.ts の saveStudyDiary の説明）。
 *
 * @param raw 画面（または AppSync の event.arguments）から届いた値 { date, minutes, mood, memo }
 * @param now 今の時刻
 * @returns 確かめて整えた値と、全部空かどうか（isEmpty）
 * @throws 範囲の外の値があれば、エラー（画面に出せる日本語のメッセージ）
 */
export function parseDiaryInput(raw: unknown, now: Date): DiaryInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const date = parseDiaryDate(r.date, now);
  const minutes = parseMinutes(r.minutes);
  const mood = parseMood(r.mood);
  const memo = parseMemo(r.memo);
  // 時間 0分 は「0分と書いた」という値なので、空には数えない（null だけが空）
  const isEmpty = minutes === null && mood === null && memo === null;
  return { date, minutes, mood, memo, isEmpty };
}

// ---------------------------------------------------------------
// 月の範囲
// ---------------------------------------------------------------

/**
 * カレンダーで選べる月の範囲。今月から、「今日の365日前」を含む月まで。
 *
 * @param now 今の時刻
 * @returns { min: いちばん古い月, max: 今月 }（どちらも "YYYY-MM"）
 */
export function diaryMonthLimits(now: Date): { min: string; max: string } {
  const today = jstDate(now);
  return { min: addDays(today, -DIARY_PAST_DAYS_MAX).slice(0, 7), max: today.slice(0, 7) };
}

/**
 * その日の日記を書けるか（カレンダーの日のボタンを押せるか）。parseDiaryDate のエラーにならない日なら true。
 *
 * @param date "YYYY-MM-DD"
 * @param now 今の時刻
 */
export function isDiaryDateSelectable(date: string, now: Date): boolean {
  try {
    parseDiaryDate(date, now);
    return true;
  } catch {
    return false;
  }
}

/**
 * 読む月（"YYYY-MM"）を確かめる。getStudyDiary の引数と、画面の「前の月」「次の月」で使います。
 * 範囲を決めているのは、1回に読む量を1か月分に限り、とても古い月や先の月を何回も読ませないためです。
 *
 * @param value 画面から届いた値
 * @param now 今の時刻
 * @returns 確かめた月 "YYYY-MM"
 * @throws 形がちがう・ない月（13月など）・範囲の外なら、エラー
 */
export function parseMonth(value: unknown, now: Date): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    throw new Error("月の形が正しくありません（例：2026-11）");
  }
  const m = Number(value.slice(5, 7));
  if (m < 1 || m > 12) throw new Error("存在しない月です");
  const { min, max } = diaryMonthLimits(now);
  if (value > max) throw new Error("今月より先の月は読めません");
  if (value < min) throw new Error("読めるのは、365日前を含む月までです");
  return value;
}

/**
 * 日本の日付の 0:00 を、UTC の時刻（ISO 形式）にする。
 * 日本は UTC より9時間進んでいるので、日本の 0:00 は、UTC では前の日の 15:00 です。
 *
 * @param date 日本の日付 "YYYY-MM-DD"
 * @returns 例：jstDayStartIso("2026-11-21") → "2026-11-20T15:00:00.000Z"
 */
export function jstDayStartIso(date: string): string {
  return `${addDays(date, -1)}T15:00:00.000Z`;
}

/**
 * 1か月分の日付の範囲と、AnswerHistory を読むときの時刻の範囲。
 *
 * AnswerHistory の answeredAt は、new Date().toISOString() で書いた UTC の時刻（ミリ秒まで）です。
 * 「その月の日本の 0:00 から、次の月の日本の 0:00 の前まで」を読みたいので、
 *   fromIso ≦ answeredAt ＜ toIso
 * が読む範囲です。DynamoDB の Query の BETWEEN は両端を含むので、BETWEEN には lastIso（toIso の1ミリ秒前）を使います。
 *
 * @param month "YYYY-MM"（parseMonth で確かめたもの）
 * @returns firstDate・lastDate … その月の最初と最後の日（"YYYY-MM-DD"。StudyDiary を読む範囲）
 *          fromIso・toIso      … 時刻の範囲（toIso は含まない）
 *          lastIso             … toIso の1ミリ秒前（BETWEEN の終わりに使う）
 */
export function monthRange(month: string): {
  firstDate: string;
  lastDate: string;
  fromIso: string;
  toIso: string;
  lastIso: string;
} {
  const firstDate = `${month}-01`;
  // 次の月の1日：32日足すと必ず次の月に入るので、その月の1日にそろえる
  const nextFirst = `${addDays(firstDate, 32).slice(0, 7)}-01`;
  const lastDate = addDays(nextFirst, -1);
  const toIso = jstDayStartIso(nextFirst);
  return {
    firstDate,
    lastDate,
    fromIso: jstDayStartIso(firstDate),
    toIso,
    lastIso: new Date(Date.parse(toIso) - 1).toISOString(),
  };
}

// ---------------------------------------------------------------
// その日に解いた問題の記録
// ---------------------------------------------------------------

/**
 * 解答の記録を、日本の日付ごとにまとめる。
 * 同じ問題を何回解いても、解いた回数だけ数えます（マイページの tallyAnswers と同じ数え方）。
 * 模擬試験で未解答のまま提出した問題も、記録が1件あるので1件（不正解）として数えます（03-features.md 11-6 の D3）。
 *
 * 記録に exam（どの試験か）があれば、試験ごとの内わけ byExam も作ります（2026-12-14。解いた数の多い順）。
 *
 * @param rows 解答の記録（answeredAt と correct。exam はあれば使う）
 * @returns 日ごとの { date, answered, correct, byExam? }。日付の古い順。記録のない日は入れない
 */
export function summarizeAnswersByDay(
  rows: readonly { answeredAt: string; correct: boolean; exam?: string }[],
): DailyAnswers[] {
  const byDate = new Map<string, DailyAnswers & { exams: Map<string, ExamAnswers> }>();
  for (const row of rows) {
    const t = Date.parse(row.answeredAt);
    if (Number.isNaN(t)) continue; // 時刻の読めない記録は数えない（壊れた記録で全体が止まらないように）
    const date = jstDate(new Date(t));
    const d = byDate.get(date) ?? { date, answered: 0, correct: 0, exams: new Map<string, ExamAnswers>() };
    d.answered += 1;
    if (row.correct === true) d.correct += 1;
    if (row.exam) {
      const e = d.exams.get(row.exam) ?? { exam: row.exam, answered: 0, correct: 0 };
      e.answered += 1;
      if (row.correct === true) e.correct += 1;
      d.exams.set(row.exam, e);
    }
    byDate.set(date, d);
  }
  return [...byDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ exams, ...d }) =>
      exams.size > 0 ? { ...d, byExam: [...exams.values()].sort((a, b) => b.answered - a.answered) } : d,
    );
}

/**
 * 日ごとの記録を、試験1つ分だけにしぼる（基本情報のサイトの日記で、基本情報の数だけを出すため。2026-12-14）。
 * 内わけ（byExam）のない記録（前の API）は、そのまま返します。
 *
 * @param daily 日ごとの記録
 * @param exam 試験の ID（例 "fe"）
 * @returns その試験の数だけにした日ごとの記録（その試験を解いていない日は入れない）
 */
export function dailyForExam(daily: readonly DailyAnswers[], exam: string): DailyAnswers[] {
  const out: DailyAnswers[] = [];
  for (const d of daily) {
    if (!d.byExam) {
      out.push(d);
      continue;
    }
    const e = d.byExam.find((x) => x.exam === exam);
    if (e) out.push({ date: d.date, answered: e.answered, correct: e.correct });
  }
  return out;
}

/**
 * 正答率（整数の%）。0件のときは「出さない」ので null にします（0% と区別するため）。
 *
 * @param daily その日の { answered, correct }
 * @returns 0〜100 の整数（四捨五入）。0件なら null
 */
export function accuracyPercent(daily: Pick<DailyAnswers, "answered" | "correct">): number | null {
  if (daily.answered <= 0) return null;
  return Math.round((daily.correct / daily.answered) * 100);
}

// ---------------------------------------------------------------
// DB の項目 → 画面に返す形
// ---------------------------------------------------------------

/**
 * DynamoDB の StudyDiary の項目を、画面に返す形（DiaryEntry）に直す。
 * userId・id・__typename などは返しません（画面には要らないため）。
 * 値の形がおかしい項目は null にして、画面が壊れないようにします。
 *
 * @param item DynamoDB から読んだ項目
 * @returns DiaryEntry
 */
export function toDiaryEntry(item: Record<string, unknown>): DiaryEntry {
  const mood = item.mood;
  return {
    date: String(item.date ?? ""),
    minutes: typeof item.minutes === "number" ? item.minutes : null,
    mood: typeof mood === "string" && (DIARY_MOODS as readonly string[]).includes(mood) ? (mood as DiaryMood) : null,
    memo: typeof item.memo === "string" ? item.memo : null,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
  };
}

// ---------------------------------------------------------------
// カレンダー
// ---------------------------------------------------------------

/** 曜日の文字（日曜はじまり。Date の getUTCDay() の 0〜6 と同じ順） */
const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

/**
 * その日付の曜日（"日"〜"土"）。見出しの「11月21日（土）」などに使います。
 * 日付だけを UTC の 0:00 として読むので、時差の影響を受けません。
 *
 * @param date "YYYY-MM-DD"
 */
export function jaWeekday(date: string): string {
  return WEEKDAYS_JA[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

/**
 * 1か月分のカレンダーの並び（日曜はじまり）。
 * 1週を7つの配列にし、その月でない枠（1日より前・末日より後）は null にします。
 *
 * @param month "YYYY-MM"
 * @returns 例：2026-11（1日が日曜）→ [["2026-11-01", …, "2026-11-07"], …, ["2026-11-29", "2026-11-30", null, …]]
 */
export function calendarWeeks(month: string): (string | null)[][] {
  const { firstDate, lastDate } = monthRange(month);
  const days: (string | null)[] = [];
  // 1日の曜日の数だけ、前を空ける（日曜なら0個、土曜なら6個）
  const lead = new Date(`${firstDate}T00:00:00Z`).getUTCDay();
  for (let i = 0; i < lead; i++) days.push(null);
  for (let d = firstDate; d <= lastDate; d = addDays(d, 1)) days.push(d);
  // 最後の週も7つにそろえる
  while (days.length % 7 !== 0) days.push(null);

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}
