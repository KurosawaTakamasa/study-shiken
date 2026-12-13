"use client";
/*
  ================================================================
  DiaryEditor：1日分の日記を書く・書き直す入力欄（学習日記 M15。03-features.md 11章）
  ================================================================
  書ける項目は3つです（どれも書かなくてもかまいません）。
    - 勉強した時間（分）  … 数字を書く入力欄（0〜1440）
    - 手ごたえ            … 「◎ よくできた」「○ ふつう」「△ むずかしかった」のボタン。もう一度押すと選んでいない状態に戻る
    - メモ                … 自由に書ける欄（1000文字まで。「あと○文字」を出す）
  「その日に解いた問題の数・正答率」は自動の記録なので、ここでは入力しません（DiaryAutoRecord で出す）。

  ■ 保存のしかた
    「保存する」を押すと、まず apps/fe/shared/study-diary.ts の parseDiaryInput で、サーバーと同じ決まりで確かめます。
    範囲の外なら、送らずにその場でやさしい文でお知らせします（通信を待たずに直せるように）。
    そのあと saveStudyDiary（同じフォルダの diary-api.ts）でサーバーに送ります。サーバーでも同じ関数で必ず確かめるので、
    画面の確認は「親切のため」で、守りの本体はサーバー側です（API は画面を通さずにも呼べるため）。
    その日の日記は丸ごと置き換わります。3つとも空にして保存すると、その日の日記が消えます（11-6 の D2）。

  ■ 時間の入力欄を type="number" にしていない理由
    type="number" の欄に「1e」や「abc」のような、数として読めない文字を入れると、ブラウザは
    input.value を空の文字（""）にしてしまいます。すると画面からは「書いていない」のと見分けがつかず、
    書き直しのときに、もとの 45分 が知らないうちに消えてしまいます（その日の日記は丸ごと置き換わるため）。
    そこで type="text" にして、書いた文字をそのまま parseDiaryInput（サーバーと同じ関数）で確かめ、
    数字でなければ「数字で書けます」とお知らせします。inputMode="numeric" で、スマホでは数字のキーボードを出します。

  ■ フォーカス（キーボードで今操作している場所）
    「書き直す」を押して入力欄に切り替わったときは、押したボタンが消えてしまうので、
    最初の入力欄（勉強した時間）にフォーカスを移します（focusOnMount）。
    移さないと、フォーカスがページの先頭に戻り、キーボードの人が Tab でたどり直すことになるためです。

  "use client" にしているのは、入力中の値を useState で持ち、ボタンを押したときの処理があるためです。
*/

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { countChars } from "../../../../apps/fe/shared/feedback";
import {
  DIARY_MEMO_MAX,
  DIARY_MINUTES_MAX,
  DIARY_MOOD_LABELS,
  DIARY_MOODS,
  parseDiaryInput,
  type DiaryEntry,
  type DiaryMood,
} from "../../../../apps/fe/shared/study-diary";
import { Button } from "../Button";
import { saveStudyDiary } from "./diary-api";

/**
 * 今の時刻。new Date() は呼ぶたびに結果が変わるので、部品の外の関数にしています
 * （StudyStreak.tsx と同じ理由。部品の中で直接呼ぶと、描き直すたびに値が変わってしまうため）。
 */
function currentTime(): Date {
  return new Date();
}

/**
 * 1日分の日記の入力欄。
 *
 * @param props.date 書く日の日付 "YYYY-MM-DD"
 * @param props.entry 保存してある日記（まだ書いていなければ null）。入力欄の最初の値になる
 * @param props.onSaved 保存できたときに呼ぶ。引数は保存したあとの日記（全部空にして消したときは null）
 * @param props.onCancel 「やめる」を押したときに呼ぶ（書き直しのときだけ渡す。なければボタンを出さない）
 * @param props.onDirtyChange 「保存していない書きかけがあるか」が変わったときに呼ぶ
 *   （ほかの日に切り替える前に、書きかけが消えることを確かめるため。StudyDiarySection が使う）
 * @param props.focusOnMount true なら、表示したときに最初の入力欄（勉強した時間）にフォーカスを移す
 */
export function DiaryEditor({
  date,
  entry,
  onSaved,
  onCancel,
  onDirtyChange,
  focusOnMount = false,
}: {
  date: string;
  entry: DiaryEntry | null;
  onSaved: (saved: DiaryEntry | null) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  focusOnMount?: boolean;
}) {
  /*
    useId ＝ ページの中で重ならない id を React に作ってもらうフック。
    label と入力欄を結びつける（htmlFor と id）ために使います。同じ部品が2つあっても混ざりません。
  */
  const baseId = useId();

  /*
    入力中の値。時間は入力欄の文字のまま（"45" や ""）持ちます。
    数に直すのは保存の前（parseDiaryInput）にまとめて行い、途中の入力（空にした直後など）でエラーを出さないためです。
  */
  const [minutes, setMinutes] = useState(entry?.minutes === null || !entry ? "" : String(entry.minutes));
  const [mood, setMood] = useState<DiaryMood | null>(entry?.mood ?? null);
  const [memo, setMemo] = useState(entry?.memo ?? "");
  const [busy, setBusy] = useState(false); // 通信中か（二度押しを防ぎ、「保存しています…」を出す）
  const [error, setError] = useState("");

  // 時間の入力欄そのもの（フォーカスを移すのに使う）。useRef で、描き直しても同じ入れ物を指し続ける
  const minutesRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // 表示したあとに1回だけ動く（focusOnMount は、この入力欄を出しているあいだ変わらないため）
    if (focusOnMount) minutesRef.current?.focus();
  }, [focusOnMount]);

  /*
    保存していない書きかけがあるか（保存してある値と、入力中の値がちがうか）。
    まだ書いていない日は、何か書いてあれば「書きかけ」です。
  */
  const savedMinutes = entry?.minutes === null || !entry ? "" : String(entry.minutes);
  const dirty =
    minutes.trim() !== savedMinutes || mood !== (entry?.mood ?? null) || memo.trim() !== (entry?.memo ?? "").trim();
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  // この入力欄が消えるとき（保存したあと・ほかの日に切り替えたとき）は、書きかけはもうない
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  /*
    メモの文字数。サーバーと同じ数え方（改行を \n にそろえ、前後の空白を除いてから countChars で数える）にします。
    数え方がちがうと、「あと3文字」と出ていたのにサーバーで断られる、ということが起きるためです。
  */
  const memoLength = countChars(memo.replace(/\r\n?/g, "\n").trim());
  const memoLeft = DIARY_MEMO_MAX - memoLength;
  const tooLong = memoLeft < 0;

  /** 手ごたえのボタン。選んでいるボタンをもう一度押すと、選んでいない状態に戻す */
  function toggleMood(value: DiaryMood) {
    setMood((prev) => (prev === value ? null : value));
  }

  /**
   * 「保存する」を押したとき。
   * async/await ＝ 通信のように時間のかかる処理の終わりを、上から順に書いたまま待てる書き方です。
   */
  async function submit(e: FormEvent<HTMLFormElement>) {
    // フォームの標準の動き（ページの再読み込み）を止める
    e.preventDefault();
    setError("");

    // 1) 送る前に、サーバーと同じ決まりで確かめる
    let input;
    try {
      input = parseDiaryInput({ date, minutes, mood, memo }, currentTime());
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    // 2) サーバーに送る。時間・気分・メモは、空でもいつも全部送る（その日の日記を丸ごと置き換えるため）
    setBusy(true);
    try {
      const saved = await saveStudyDiary({
        date: input.date,
        minutes: input.minutes,
        mood: input.mood,
        memo: input.memo,
      });
      onSaved(saved);
    } catch (err) {
      /*
        saveStudyDiary は、失敗の理由に合わせた文（サーバーの日本語の理由、または「通信の状態を確かめて…」）を
        メッセージにして例外を投げる作りです（diary-api.ts）。ここでは、その前に「保存できませんでした。」を付けるだけにします。
        理由を分けるのは、日付が変わって書けない日になったときなどに、「通信」のせいだと勘ちがいさせないためです。
      */
      const message = (err as Error)?.message || "時間をおいて、もう一度お試しください。";
      setError(`保存できませんでした。${message}`);
    } finally {
      // finally ＝ うまくいっても失敗しても、最後に必ず動かす部分
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="日記の入力" className="space-y-4">
      {/* ---- 勉強した時間 ---- */}
      <div>
        <label htmlFor={`${baseId}-minutes`} className="mb-1 block text-sm font-bold">
          勉強した時間
        </label>
        <div className="flex items-center gap-2">
          <input
            ref={minutesRef}
            id={`${baseId}-minutes`}
            // type="number" にしない理由は、ファイルの先頭のコメント
            type="text"
            // inputMode="numeric" ＝ スマホで数字のキーボードを出す指定
            inputMode="numeric"
            autoComplete="off"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            aria-describedby={`${baseId}-minutes-hint`}
            // min-h-11 ＝ 高さ 44px 以上（指で押しやすい大きさ。docs/design/guidelines.md）
            className="min-h-11 w-28 rounded-md border border-line bg-white px-3 py-2 tabular-nums"
          />
          <span>分</span>
        </div>
        <p id={`${baseId}-minutes-hint`} className="mt-1 text-xs text-sub">
          0〜{DIARY_MINUTES_MAX}分で書けます（書かなくてもかまいません）。
        </p>
      </div>

      {/* ---- 手ごたえ ---- */}
      {/*
        fieldset と legend ＝ いくつかの入力をひとまとめにして、そのまとまりの名前を付ける HTML の要素。
        読み上げソフトでは「手ごたえ、グループ」のように、まとまりの名前が先に読まれます。
        ボタンには aria-pressed（押されているか）を付けます。ラジオボタンにしなかったのは、
        「もう一度押すと選んでいない状態に戻る」動きが、ラジオボタンの決まり（どれか1つは選ばれている）と合わないためです。
      */}
      <fieldset>
        <legend className="mb-1 text-sm font-bold">手ごたえ</legend>
        <div className="flex flex-wrap gap-2">
          {DIARY_MOODS.map((value) => {
            const pressed = mood === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={pressed}
                onClick={() => toggleMood(value)}
                // 選んでいるかは、色だけでなく太い枠と太字でも分かるようにする
                className={`min-h-11 rounded-md border px-3 py-2 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                  pressed ? "border-2 border-navy bg-navy text-white font-bold" : "border-line bg-white text-ink"
                }`}
              >
                {DIARY_MOOD_LABELS[value]}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-sub">選んだボタンをもう一度押すと、選ぶのをやめられます。</p>
      </fieldset>

      {/* ---- メモ ---- */}
      <div>
        <label htmlFor={`${baseId}-memo`} className="mb-1 block text-sm font-bold">
          メモ
        </label>
        <textarea
          id={`${baseId}-memo`}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          rows={4}
          aria-describedby={`${baseId}-memo-count`}
          placeholder="今日やったこと、わかったこと、次にやることなど"
          className="w-full rounded-md border border-line bg-white p-2 text-sm"
        />
        {/* 文字数は色だけでなく「多すぎます」の文字でも伝える */}
        <p
          id={`${baseId}-memo-count`}
          className={`text-right text-xs ${tooLong ? "font-bold text-ng" : "text-sub"}`}
          data-testid="diary-memo-count"
        >
          {tooLong ? `${-memoLeft}文字多すぎます（${DIARY_MEMO_MAX}文字まで）` : `あと${memoLeft}文字`}
        </p>
      </div>

      {error && (
        // role="alert" ＝ 読み上げソフトに、すぐに読み上げてもらうための印
        <p role="alert" className="text-sm text-ng">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy || tooLong}>
          {busy ? "保存しています…" : "保存する"}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            やめる
          </Button>
        )}
      </div>
      <p className="text-xs text-sub">3つとも空にして保存すると、この日の日記は消えます。</p>
    </form>
  );
}
