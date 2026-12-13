"use client";
/*
  ================================================================
  DiaryCalendar：学習日記の一覧（カレンダーの形。学習日記 M15。03-features.md 11章）
  ================================================================
  1か月分の日を、日曜はじまりの表（7列）に並べます。それぞれの日はボタンで、押すとその日の日記を開きます。
    - 日記を書いた日   … 「✎」の印
    - 問題を解いた日   … 「12問」のように、解いた問題の数
    - 今日             … 太い枠
    - 選んでいる日     … 紺色の背景（aria-pressed="true"）
    - 書けない日       … 明日より先と、365日より前の日は押せない（disabled）
  印は色だけに頼らず、記号や文字でも示します。読み上げソフトには、ボタンごとに
  「11月21日（土）、今日、日記あり、12問」のような文で伝えます。
  この文は aria-label ではなく、ボタンの中の「見えない文字」（sr-only）として置き、見た目の数字や印は aria-hidden にします。
  aria-label にすると、見た目の文字「21 12問」が、読み上げの名前「11月21日（土）、今日、12問」の中にそのまま
  含まれないため、音声で操作する人（「21 12問を押す」と話す）が押せなくなるおそれがあるからです
  （axe の label-content-name-mismatch。WCAG 2.5.3「名前に見た目のラベルを含める」）。

  ■ 表（table）にした理由
    カレンダーは「曜日の列 × 週の行」の表なので、<table> と <th scope="col">（列の見出し）で書くと、
    読み上げソフトが「土曜日の列」のように、表として伝えてくれます。

  ■ 「カレンダーを飛ばす」ボタン
    日はすべてボタンなので、キーボードの人がカレンダーより下（受験日・履歴など）へ進むには、
    Tab を30回ほど押すことになります。そこで、表の前に「カレンダーを飛ばす」ボタンを置きます。
    ふだんは見えず（sr-only）、Tab でフォーカスが来たときだけ見えます（focus:not-sr-only）。
    押すと、表のあとの説明の文（tabIndex={-1}）にフォーカスを移すので、次の Tab はカレンダーの下へ進みます。

  ■ スマホ幅（375px）
    7列を table-fixed（列の幅をそろえる）で並べ、文字を小さくして、横にはみ出さないようにしています。

  "use client" にしているのは、ボタンを押したときの処理（onClick）があるためです。
*/

import { useRef } from "react";

import { calendarWeeks, isDiaryDateSelectable, type StudyDiaryMonth } from "../../../../apps/fe/shared/study-diary";
import { addMonths, jaDateLabel, jaMonthLabel } from "./diary-format";

/** 列の見出し（日曜はじまり） */
const WEEKDAY_HEADERS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/**
 * カレンダー。
 *
 * @param props.month 表示している月 "YYYY-MM"
 * @param props.data その月の日記と解いた問題の記録。読み込み中なら undefined（印を出さずに日だけ並べる）
 * @param props.today 今日の日付 "YYYY-MM-DD"
 * @param props.now 今の時刻（押せる日かを決めるのに使う）
 * @param props.limits 選べる月の範囲 { min, max }（"YYYY-MM"）
 * @param props.selectedDate 選んでいる日 "YYYY-MM-DD"
 * @param props.onSelect 日を押したときに呼ぶ
 * @param props.onMonthChange 「前の月」「次の月」を押したときに呼ぶ（動かしたあとの月を渡す）
 */
export function DiaryCalendar({
  month,
  data,
  today,
  now,
  limits,
  selectedDate,
  onSelect,
  onMonthChange,
}: {
  month: string;
  data: StudyDiaryMonth | undefined;
  today: string;
  now: Date;
  limits: { min: string; max: string };
  selectedDate: string;
  onSelect: (date: string) => void;
  onMonthChange: (month: string) => void;
}) {
  /*
    日付から「日記があるか」「解いた数」をすぐ引けるように、Set（値の集まり）と Map（キーと値の組を覚えるしくみ）にしておく。
    配列のまま毎回 find で探すと、日の数（約30）×日記の数だけ調べることになるため。
  */
  const hasEntry = new Set(data?.entries.map((e) => e.date) ?? []);
  const answered = new Map((data?.daily ?? []).map((d) => [d.date, d.answered]));

  const prevMonth = addMonths(month, -1);
  const nextMonth = addMonths(month, 1);
  // "YYYY-MM" は文字の大小がそのまま月の前後になるので、文字のまま比べられる
  const canPrev = prevMonth >= limits.min;
  const canNext = nextMonth <= limits.max;
  const captionId = `diary-calendar-${month}`;
  // 表のあとの説明の文（「カレンダーを飛ばす」で、ここにフォーカスを移す）
  const afterTableRef = useRef<HTMLParagraphElement>(null);

  /** 月を動かすボタンの見た目（押せないときは薄くする。押せないことは disabled で読み上げソフトにも伝わる） */
  const navClass =
    "min-h-11 rounded-md border border-line bg-white px-3 text-sm text-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div data-testid="diary-calendar">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" className={navClass} onClick={() => onMonthChange(prevMonth)} disabled={!canPrev}>
          <span aria-hidden="true">← </span>前の月
        </button>
        {/* aria-live ＝ 月を動かしたとき、新しい月の名前を読み上げソフトに伝える */}
        <p id={captionId} className="font-bold text-navy" aria-live="polite">
          {jaMonthLabel(month)}
        </p>
        <button type="button" className={navClass} onClick={() => onMonthChange(nextMonth)} disabled={!canNext}>
          次の月<span aria-hidden="true"> →</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => afterTableRef.current?.focus()}
        className="sr-only focus:not-sr-only focus:mb-2 focus:inline-block focus:min-h-11 focus:rounded-md focus:border focus:border-line focus:bg-white focus:px-3 focus:text-sm focus:text-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        カレンダーを飛ばす
      </button>

      <table className="w-full table-fixed border-collapse text-center" aria-labelledby={captionId}>
        <thead>
          <tr>
            {WEEKDAY_HEADERS.map((w, i) => (
              <th
                key={w}
                scope="col"
                // 日曜は赤、土曜は青の文字にする（曜日の文字があるので、色だけで伝えていることにはならない）
                className={`pb-1 text-xs font-bold ${i === 0 ? "text-ng" : i === 6 ? "text-sel" : "text-sub"}`}
              >
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendarWeeks(month).map((week, wi) => (
            <tr key={wi}>
              {week.map((date, di) => (
                <td key={date ?? `empty-${wi}-${di}`} className="p-0.5 align-top">
                  {date && (
                    <DayButton
                      date={date}
                      isToday={date === today}
                      selected={date === selectedDate}
                      selectable={isDiaryDateSelectable(date, now)}
                      written={hasEntry.has(date)}
                      answered={answered.get(date) ?? 0}
                      onSelect={onSelect}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* 印の意味（凡例）。カレンダーの小さな印だけでは意味が分かりにくいので、文で添える */}
      {/* tabIndex={-1} ＝ Tab では止まらないが、「カレンダーを飛ばす」から focus() でフォーカスを移せるようにする指定 */}
      <p ref={afterTableRef} tabIndex={-1} className="mt-2 text-xs text-sub">
        <span aria-hidden="true">✎</span> は日記を書いた日、「◯問」はその日に解いた問題の数です。日を押すと、その日の日記を開きます。
      </p>
    </div>
  );
}

/**
 * カレンダーの1日分のボタン。
 *
 * @param props.date 日付 "YYYY-MM-DD"
 * @param props.isToday 今日か
 * @param props.selected 選んでいるか
 * @param props.selectable 押せるか（日記を書ける日か）
 * @param props.written 日記を書いた日か
 * @param props.answered その日に解いた問題の数（のべ）
 * @param props.onSelect 押したときに呼ぶ
 */
function DayButton({
  date,
  isToday,
  selected,
  selectable,
  written,
  answered,
  onSelect,
}: {
  date: string;
  isToday: boolean;
  selected: boolean;
  selectable: boolean;
  written: boolean;
  answered: number;
  onSelect: (date: string) => void;
}) {
  // 読み上げ用の文。見た目の印（✎・12問・太い枠）と同じことを、言葉で伝える
  const label = [
    jaDateLabel(date),
    isToday ? "今日" : null,
    written ? "日記あり" : null,
    answered > 0 ? `${answered}問` : null,
  ]
    .filter(Boolean)
    .join("、");

  // 選んでいる日は紺の背景、今日は太い枠。どちらも色だけでなく、枠の太さや aria-pressed でも分かるようにする
  const stateClass = selected
    ? "bg-navy text-white"
    : selectable
      ? "bg-white text-ink hover:bg-bg"
      : "bg-transparent text-sub opacity-50";
  const todayClass = isToday ? "border-2 border-accent" : "border border-line";

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      disabled={!selectable}
      aria-pressed={selected}
      data-date={date}
      className={`relative flex min-h-12 w-full flex-col items-center justify-start rounded-md px-0 py-1 leading-tight focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-sel disabled:cursor-not-allowed ${stateClass} ${todayClass}`}
    >
      {/* 読み上げソフトに伝える文（見えない。sr-only）。見た目の数字や印は、下で aria-hidden にしている */}
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className={`text-sm tabular-nums ${isToday ? "font-bold" : ""}`}>
        {Number(date.slice(8, 10))}
      </span>
      {/* 印は上の見えない文で伝えているので、ここは見た目だけ（aria-hidden） */}
      <span aria-hidden="true" className="text-[10px]">
        {written ? "✎" : " "}
      </span>
      {answered > 0 && (
        <span aria-hidden="true" className="text-[10px] tabular-nums">
          {/* 4けた以上だとボタンの幅に収まらないので、100問以上は「99+問」にする（正しい数は見えない文にある） */}
          {answered > 99 ? "99+" : answered}問
        </span>
      )}
    </button>
  );
}
