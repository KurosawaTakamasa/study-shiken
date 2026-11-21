"use client";
/*
  ================================================================
  DiaryDay：選んだ1日分の日記（学習日記 M15。03-features.md 11章）
  ================================================================
  カレンダーで選んだ日（はじめは今日）について、次を上から並べます。
    1. 見出し          … 今日なら「今日の日記を書く」、ほかの日は「11月21日（土）の日記」
    2. 自動の記録      … その日に解いた問題の数・正答率（DiaryAutoRecord）
    3. 日記の中身      … まだ書いていなければ入力欄（DiaryEditor）。
                          書いてあれば、保存した内容（DiaryView）と「書き直す」ボタン
    4. 保存のお知らせ  … 「保存しました」など（aria-live で読み上げソフトにも伝える）

  メモは React の文字としてそのまま出します（dangerouslySetInnerHTML は使いません）。
  利用者が書いた文字を HTML として読み込むと、<script> などを書かれたときに、それが動いてしまうおそれがあるためです
  （CLAUDE.md の「絶対に守るルール」の7）。改行は CSS の white-space: pre-wrap（whitespace-pre-wrap）で見せます。

  "use client" にしているのは、「書き直す」の開け閉めと、保存のお知らせを useState で持つためです。
*/

import { useState } from "react";

import { DIARY_MOOD_LABELS, type DailyAnswers, type DiaryEntry } from "../../../shared/study-diary";
import { DiaryAutoRecord } from "@/components/diary/DiaryAutoRecord";
import { DiaryEditor } from "@/components/diary/DiaryEditor";
import { Button } from "@/components/ui/Button";
import { jaDateLabel, minutesLabel } from "@/lib/diary-format";

/**
 * 保存してある日記の中身（読むだけの表示）。
 * <dl>・<dt>・<dd> ＝「項目の名前と、その中身」の組を表す HTML の要素。読み上げソフトにも組として伝わります。
 *
 * @param props.entry 保存してある日記
 */
function DiaryView({ entry }: { entry: DiaryEntry }) {
  return (
    <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]" data-testid="diary-view">
      <dt className="font-bold text-sub">勉強した時間</dt>
      <dd>{entry.minutes === null ? "—" : minutesLabel(entry.minutes)}</dd>
      <dt className="font-bold text-sub">手ごたえ</dt>
      <dd>{entry.mood === null ? "—" : DIARY_MOOD_LABELS[entry.mood]}</dd>
      <dt className="font-bold text-sub">メモ</dt>
      {/*
        whitespace-pre-wrap ＝ 改行と空白を書いたとおりに見せ、長い行は折り返す。
        break-words ＝ 長い英数字（URL など）も途中で折り返し、スマホ幅で横にはみ出さないようにする
      */}
      <dd className="break-words whitespace-pre-wrap" data-testid="diary-view-memo">
        {entry.memo ?? "—"}
      </dd>
    </dl>
  );
}

/**
 * 選んだ1日分の日記。
 * 日付が変わったら部品ごと作り直す（親で key={date} を付ける）ので、入力欄やお知らせが前の日の分のまま残りません。
 *
 * @param props.date 選んだ日 "YYYY-MM-DD"
 * @param props.isToday 今日か
 * @param props.entry その日の日記（まだ書いていなければ null）
 * @param props.daily その日に解いた問題の記録（1問も解いていなければ null）
 * @param props.onSaved 保存できたときに呼ぶ（親が持っている1か月分の日記を書きかえるため）
 */
export function DiaryDay({
  date,
  isToday,
  entry,
  daily,
  onSaved,
}: {
  date: string;
  isToday: boolean;
  entry: DiaryEntry | null;
  daily: DailyAnswers | null;
  onSaved: (date: string, saved: DiaryEntry | null) => void;
}) {
  // 書き直し中か。まだ書いていない日は、はじめから入力欄を出すので、ここは「書いてある日」でだけ使う
  const [editing, setEditing] = useState(false);
  // 保存のあとのお知らせ（「保存しました」など）
  const [status, setStatus] = useState("");

  /** 保存できたとき：お知らせを出し、表示を「保存した内容」に戻し、親に知らせる */
  function handleSaved(saved: DiaryEntry | null) {
    setStatus(saved ? "保存しました。" : "この日の日記を消しました。");
    setEditing(false);
    onSaved(date, saved);
  }

  const headingId = `diary-day-${date}`;
  const showEditor = !entry || editing;

  return (
    <section aria-labelledby={headingId} className="rounded-md bg-bg p-4" data-testid="diary-day">
      <h3 id={headingId} className="mb-2 font-bold text-navy">
        {isToday ? "今日の日記を書く" : `${jaDateLabel(date)}の日記`}
      </h3>
      {isToday && <p className="mb-2 text-xs text-sub">{jaDateLabel(date)}</p>}

      <div className="mb-4">
        <DiaryAutoRecord daily={daily} isToday={isToday} />
      </div>

      {showEditor ? (
        <DiaryEditor
          date={date}
          entry={entry}
          onSaved={handleSaved}
          // 書いてある日の書き直しのときだけ「やめる」を出す（まだ書いていない日は、やめる先の表示がないため）
          onCancel={entry ? () => setEditing(false) : undefined}
        />
      ) : (
        <>
          <DiaryView entry={entry} />
          <div className="mt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setStatus("");
                setEditing(true);
              }}
            >
              書き直す
            </Button>
          </div>
        </>
      )}

      {/*
        aria-live="polite" ＝ 中の文字が変わったら、読み上げソフトが今の読み上げのあとで読んでくれる印。
        お知らせがないときも、この枠そのものは置いておきます（あとから枠ごと出すと、読まれないことがあるため）。
      */}
      <p aria-live="polite" className="mt-3 text-sm font-bold text-ok" data-testid="diary-status">
        {status && (
          <>
            <span aria-hidden="true">◯ </span>
            {status}
          </>
        )}
      </p>
    </section>
  );
}
