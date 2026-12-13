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

  ■ フォーカス（キーボードで今操作している場所）の移し方
    入力欄と保存した内容を入れ替えると、押したボタン（「保存する」「書き直す」「やめる」）が画面から消えます。
    そのままだとフォーカスがページの先頭（body）に戻り、キーボードの人は Tab でたどり直すことになるので、
    入れ替えたあとに、次に使いそうな場所へフォーカスを移します。
      - 保存した・やめた     → 「書き直す」ボタン
      - 「書き直す」を押した → 最初の入力欄（勉強した時間。DiaryEditor の focusOnMount）
      - カレンダーで日を選んだ → この欄の見出し（focusHeadingOnMount。見出しは tabIndex={-1} で、
                                 Tab では止まらないが、プログラムからはフォーカスできるようにしている）
    カレンダーの日を押したときに見出しへ移すのは、スマホ幅ではこの欄がカレンダーより上にあって画面の外になり、
    押しても何が変わったか分からないためです（見出しまで画面を動かし、読み上げソフトには見出しの文を読ませる）。

  "use client" にしているのは、「書き直す」の開け閉めと、保存のお知らせを useState で持つためです。
*/

import { useEffect, useRef, useState } from "react";

import { DIARY_MOOD_LABELS, type DailyAnswers, type DiaryEntry } from "../../../../apps/fe/shared/study-diary";
import { DiaryAutoRecord, type ExamLabelFn } from "./DiaryAutoRecord";
import { DiaryEditor } from "./DiaryEditor";
import { Button } from "../Button";
import { jaDateLabel, minutesLabel } from "./diary-format";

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
 * @param props.onDirtyChange 入力欄に保存していない書きかけがあるかが変わったときに呼ぶ（DiaryEditor へそのまま渡す）
 * @param props.focusHeadingOnMount true なら、表示したときに見出しまで画面を動かしてフォーカスを移す
 * @param props.examLabel 試験の短い名前を返す関数（入口で、試験ごとの内わけに名前を出すため。DiaryAutoRecord へそのまま渡す）
 *   （カレンダーで日を選んだとき。ページを開いたときは false にして、勝手に動かさない）
 */
export function DiaryDay({
  date,
  isToday,
  entry,
  daily,
  onSaved,
  onDirtyChange,
  focusHeadingOnMount = false,
  examLabel,
}: {
  date: string;
  isToday: boolean;
  entry: DiaryEntry | null;
  daily: DailyAnswers | null;
  onSaved: (date: string, saved: DiaryEntry | null) => void;
  onDirtyChange?: (dirty: boolean) => void;
  focusHeadingOnMount?: boolean;
  examLabel?: ExamLabelFn;
}) {
  // 書き直し中か。まだ書いていない日は、はじめから入力欄を出すので、ここは「書いてある日」でだけ使う
  const [editing, setEditing] = useState(false);
  // 保存のあとのお知らせ（「保存しました」など）
  const [status, setStatus] = useState("");

  // 見出しと「書き直す」ボタンそのもの（フォーカスを移すのに使う）
  const headingRef = useRef<HTMLHeadingElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // 「次に描いたあとで『書き直す』ボタンにフォーカスを移す」印（保存した・やめたときに立てる）
  const focusEditButtonNext = useRef(false);

  const headingId = `diary-day-${date}`;
  const showEditor = !entry || editing;

  /*
    カレンダーで日を選んだときだけ、見出しまで画面を動かしてフォーカスを移す。
    block: "nearest" ＝ 見出しがもう見えていれば動かさず、見えていなければ、見える位置まで最小限だけ動かす。
    focus の preventScroll は、上で動かしたので、focus でもう一度動かさないための指定です。
  */
  useEffect(() => {
    if (!focusHeadingOnMount) return;
    headingRef.current?.scrollIntoView({ block: "nearest" });
    headingRef.current?.focus({ preventScroll: true });
  }, [focusHeadingOnMount]);

  // 保存した・やめたあと、保存した内容と「書き直す」ボタンが出たら、そのボタンにフォーカスを移す
  useEffect(() => {
    if (!focusEditButtonNext.current || showEditor) return;
    focusEditButtonNext.current = false;
    editButtonRef.current?.focus();
  }, [showEditor]);

  /** 保存できたとき：お知らせを出し、表示を「保存した内容」に戻し、親に知らせる */
  function handleSaved(saved: DiaryEntry | null) {
    if (saved) {
      setStatus("保存しました。");
      focusEditButtonNext.current = true;
    } else if (entry) {
      setStatus("この日の日記を消しました。");
    } else {
      // まだ書いていない日に、3つとも空のまま押したとき（サーバーは何も保存しない）。消す日記はもともとない
      setStatus("書いた項目がないので、保存しませんでした。");
    }
    setEditing(false);
    onSaved(date, saved);
  }

  /** 「やめる」を押したとき：入力欄を閉じて、保存した内容に戻す */
  function cancelEditing() {
    focusEditButtonNext.current = true;
    setEditing(false);
  }

  return (
    <section aria-labelledby={headingId} className="rounded-md bg-bg p-4" data-testid="diary-day">
      {/* tabIndex={-1} ＝ Tab では止まらないが、focus() でフォーカスを移せるようにする指定 */}
      <h3 id={headingId} ref={headingRef} tabIndex={-1} className="mb-2 font-bold text-navy">
        {isToday ? "今日の日記を書く" : `${jaDateLabel(date)}の日記`}
      </h3>
      {isToday && <p className="mb-2 text-xs text-sub">{jaDateLabel(date)}</p>}

      <div className="mb-4">
        <DiaryAutoRecord daily={daily} isToday={isToday} examLabel={examLabel} />
      </div>

      {showEditor ? (
        <DiaryEditor
          date={date}
          entry={entry}
          onSaved={handleSaved}
          // 書いてある日の書き直しのときだけ「やめる」を出す（まだ書いていない日は、やめる先の表示がないため）
          onCancel={entry ? cancelEditing : undefined}
          onDirtyChange={onDirtyChange}
          // 「書き直す」を押して出したときだけ、最初の入力欄にフォーカスを移す（ページを開いたときは移さない）
          focusOnMount={editing}
        />
      ) : (
        <>
          <DiaryView entry={entry} />
          <div className="mt-4">
            <Button
              ref={editButtonRef}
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
