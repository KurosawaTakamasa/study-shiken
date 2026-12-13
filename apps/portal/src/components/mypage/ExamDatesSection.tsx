"use client";
/*
  ================================================================
  ExamDatesSection：入口のマイページの「受験日」の欄（2026-12-14 開発者の依頼「マイページで試験日の管理ができるようにして」）
  ================================================================
  決めたこと（2026-12-14 開発者の回答）：「試験ごとに登録」。
    - 試験を選んで、受験日を入れる（保存する）・消す
    - 入れた受験日は「あと○日」を近い順に出す（今日より前の日は出さない）
  保存は API の操作 updateExamDate（apps/api/src/routes/exam-dates.ts）。だれの受験日かは API がログインの印で決めるので、
  この画面から他人の受験日を変えることはできません。日付の確かめ（過去の日・2年より先を断る）も、API で必ず行います。
  基本情報の受験日は、基本情報のサイトのマイページの受験日と同じ値です（どちらで変えても、もう片方に出る）。
*/

import { useId, useState } from "react";

import { countdownText, examDateMax, type ExamDateEntry, formatExamDate, upcomingExamDates } from "../../../../fe/shared/exam-dates";
import { PORTAL_EXAM_IDS } from "../../../../fe/shared/portal-home";
import type { PortalExamId } from "../../../../fe/shared/portal-overview";

import { Button } from "@/components/ui/Button";
import { examEntry } from "@/lib/mypage-format";
import { saveExamDate } from "@/lib/portal-backend";

/**
 * 受験日の欄。
 *
 * @param props.initial API が返した受験日（getPortalOverview の examDates）
 * @param props.today 今日（"YYYY-MM-DD"。日本の日付。読み込んだときの日時から作る）
 */
export function ExamDatesSection({ initial, today }: { initial: ExamDateEntry[]; today: string }) {
  const [dates, setDates] = useState(initial);
  // 選べる試験：記録が残る試験のうち、入口の一覧にあるもの（名前を出せるもの）
  const exams = PORTAL_EXAM_IDS.filter((id) => examEntry(id) !== undefined);
  const [exam, setExam] = useState<PortalExamId>(exams[0] ?? "fe");
  const [draft, setDraft] = useState(dates.find((d) => d.exam === exam)?.date ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId(); // 入力欄と見出しを結びつける ID（useId ＝ 部品ごとに重ならない ID を作る React のしくみ）
  const upcoming = upcomingExamDates(dates, today);

  /**
   * 保存する（date が null なら消す）。うまくいけば、返ってきた一覧に置きかえる。
   *
   * @param target 試験の ID
   * @param date 受験日。null なら消す
   */
  async function run(target: PortalExamId, date: string | null) {
    setBusy(true);
    setError("");
    try {
      setDates(await saveExamDate(target, date));
      if (target === exam && date === null) setDraft("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存できませんでした。時間をおいて、もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-h`} data-testid="exam-dates">
      <h2 id={`${id}-h`} className="mb-1 text-lg font-bold">
        受験日
      </h2>
      <p className="mb-3 text-sm text-sub">試験ごとに受験日を入れると、あと何日かが出ます。基本情報の受験日は、基本情報のサイトと同じです。</p>

      {upcoming.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-xl border border-line" data-testid="exam-dates-list">
          {upcoming.map((e) => (
            <li key={e.exam} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3" data-testid={`exam-date-${e.exam}`}>
              <span className="min-w-0 flex-1 font-bold">{examEntry(e.exam)?.name ?? e.exam}</span>
              <span className="text-sm text-sub">{formatExamDate(e.date, today)}</span>
              <strong className="text-navy tabular-nums">{countdownText(e.date, today)}</strong>
              <button
                type="button"
                className="min-h-11 px-2 text-sm text-ng underline-offset-4 hover:underline disabled:opacity-50"
                disabled={busy}
                aria-label={`${examEntry(e.exam)?.name ?? e.exam}の受験日を消す`}
                onClick={() => {
                  if (window.confirm("この受験日を消しますか？")) void run(e.exam, null);
                }}
              >
                消す
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* 入れる・変える欄（noValidate ＝ ブラウザの自動の確かめを使わず、API の文でそろえて知らせるため） */}
      <form
        noValidate
        className="flex flex-wrap items-end gap-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!draft) {
            setError("受験日を選んでください。");
            return;
          }
          void run(exam, draft);
        }}
      >
        <label className="flex w-full flex-col gap-1 text-sm font-bold sm:w-auto">
          試験
          <select
            value={exam}
            onChange={(ev) => {
              const next = ev.target.value as PortalExamId;
              setExam(next);
              // 選んだ試験に、もう受験日があれば、その日を入れておく（変えるときに選び直さなくてよいように）
              setDraft(dates.find((d) => d.exam === next)?.date ?? "");
            }}
            className="min-h-11 rounded-md border border-line bg-white px-3 py-2 font-normal"
            data-testid="exam-date-exam"
          >
            {exams.map((x) => (
              <option key={x} value={x}>
                {examEntry(x)?.name ?? x}
              </option>
            ))}
          </select>
        </label>
        <label className="flex w-full flex-col gap-1 text-sm font-bold sm:w-auto">
          受験日
          <input
            type="date"
            value={draft}
            min={today}
            max={examDateMax(today)}
            onChange={(ev) => setDraft(ev.target.value)}
            className="min-h-11 rounded-md border border-line bg-white px-3 py-2 font-normal"
            aria-describedby={error ? `${id}-error` : undefined}
            data-testid="exam-date-input"
          />
        </label>
        <Button type="submit" disabled={busy}>
          {busy ? "保存しています…" : "保存する"}
        </Button>
      </form>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-ng" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
