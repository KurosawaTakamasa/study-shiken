"use client";
/*
  ================================================================
  開始画面の下半分：試験時間の選択・前回の結果・開始／再開ボタン
  ================================================================
  "use client" ＝ この部品を「ブラウザで動く部品（クライアントコンポーネント）」にする印です。
  この部品は localStorage（ブラウザの保存場所）を読み書きし、ボタンを押したときに動くので、
  サーバーではなくブラウザで動かす必要があります。

  開始ボタンを押すと、新しいセッション（解答・見直しチェック・終了時刻）を作って localStorage に保存し、
  解答画面（/exam/セッションID）へ移動します。
*/

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createSession, TIME_OPTIONS } from "../../../../shared/exam-session";
import { loadLastResult, loadSession, saveSession } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/**
 * 試験時間の選択肢を作る。先頭は「標準」で、標準と同じ分数は重ねて出さない。
 *
 * @param defaultMinutes セットの標準の試験時間（分）
 * @returns 選択肢の一覧。value は <select> の値（文字列）、minutes は分数（null は制限なし）
 */
function timeChoices(defaultMinutes: number): { value: string; label: string; minutes: number | null }[] {
  return [
    { value: "standard", label: `標準（${defaultMinutes}分）`, minutes: defaultMinutes },
    ...TIME_OPTIONS.filter((m) => m !== defaultMinutes).map((m) => ({
      value: m === null ? "none" : String(m),
      label: m === null ? "制限なし" : `${m}分`,
      minutes: m,
    })),
  ];
}

/**
 * 新しいセッションを、今の時刻で作る。
 *
 * セッションIDは、crypto.randomUUID()（ブラウザが用意している、推測されにくいランダムな ID を作る関数）で作ります。
 * M2 でログインユーザーのセッションをサーバーに保存するとき、ほかの人に ID を当てられないようにするためです。
 *
 * 部品の外に置いているのは、Date.now() や乱数のように「呼ぶたびに結果が変わる関数」を部品の中に書くと、
 * React のルール（部品は、同じ入力なら同じ表示を返す）の検査（lint）に引っかかるためです。
 * この関数はボタンを押したときにだけ呼ぶので、表示には影響しません。
 *
 * @param setId セットのID
 * @param questionCount 問題数
 * @param minutes 試験時間（分）。null なら制限なし
 */
function newSession(setId: string, questionCount: number, minutes: number | null) {
  return createSession(crypto.randomUUID(), setId, questionCount, minutes, Date.now());
}

/**
 * 開始画面の操作部分。
 *
 * @param props.setId セットのID
 * @param props.defaultMinutes 標準の試験時間（分）
 * @param props.questionCount 問題数
 */
export function StartForm({
  setId,
  defaultMinutes,
  questionCount,
}: {
  setId: string;
  defaultMinutes: number;
  questionCount: number;
}) {
  /*
    useRouter ＝ プログラムから画面を移動するためのフック。router.push("/…") で移動できる。
    useState ＝ 部品の中で「変わる値」を覚えておくフック。[今の値, 値を変える関数] の組を返す。
  */
  const router = useRouter();
  const choices = timeChoices(defaultMinutes);
  const [choice, setChoice] = useState("standard");

  // localStorage は、ブラウザで表示が始まってから読む（use-mounted.ts の説明を参照）
  const mounted = useMounted();
  const lastResult = mounted ? loadLastResult(setId) : null;
  const saved = mounted ? loadSession() : null;
  const resumable = saved && saved.setId === setId ? saved : null; // このセットの、解答中のセッション

  /** 開始ボタン：新しいセッションを作って、解答画面へ移動する */
  function start() {
    // 別のセットを解答中なら、上書きしてよいかを確かめる（保存できるセッションは1つだけのため）
    if (saved && saved.setId !== setId) {
      const ok = window.confirm("別のセットを解答中です。新しく始めると、そちらの途中の解答は消えます。始めますか？");
      if (!ok) return;
    }
    if (resumable) {
      const ok = window.confirm("このセットの途中の解答は消えます。最初から始めますか？");
      if (!ok) return;
    }

    const minutes = choices.find((c) => c.value === choice)?.minutes ?? defaultMinutes;
    const s = newSession(setId, questionCount, minutes);
    saveSession(s);
    router.push(`/exam/${s.sessionId}`);
  }

  return (
    <div className="rounded-md border border-line bg-paper p-4">
      {resumable && (
        <div className="mb-4 rounded border border-accent bg-orange-50 p-3">
          <p className="mb-2">このセットを解答中です。続きから再開できます（閉じていた間も時間は進んでいます）。</p>
          <button
            type="button"
            onClick={() => router.push(`/exam/${resumable.sessionId}`)}
            className="rounded bg-accent px-4 py-2 font-bold text-white hover:opacity-90"
          >
            続きから再開する
          </button>
        </div>
      )}

      {/* label の htmlFor と select の id を同じにすると、文字を押しても選択欄が選ばれ、読み上げでも結びつく */}
      <label htmlFor="time" className="mb-1 block font-bold">
        試験時間
      </label>
      <select
        id="time"
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        className="mb-4 w-full rounded border border-line bg-white px-3 py-2 sm:w-60"
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      <p className="mb-4 text-sm text-sub" data-testid="last-result">
        前回の結果：
        {lastResult
          ? `${lastResult.correctCount} / ${lastResult.total}問 正解` +
            (lastResult.score !== null ? `（${lastResult.score}点）` : "") +
            `　${new Date(lastResult.date).toLocaleDateString("ja-JP")}`
          : "まだありません"}
      </p>

      <button
        type="button"
        onClick={start}
        // ブラウザでの準備（localStorage の読み込み）が終わるまでは押せないようにする
        disabled={!mounted}
        className="w-full rounded bg-navy px-6 py-3 font-bold text-white hover:bg-navy2 disabled:opacity-50 sm:w-auto"
      >
        {resumable ? "最初から始める" : "開始する"}
      </button>
    </div>
  );
}
