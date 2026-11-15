/*
  ================================================================
  擬似言語を動かす画面（/playground）：ブラウザへの保存（localStorage）
  ================================================================
  localStorage ＝ ブラウザを閉じても残る、サイトごとの小さな保存場所。ここに3つのものを保存します。

    kamokub:playground:source … 書いているプログラム（次に開いたときに、続きから書けるように）
    kamokub:playground:python … 「Python から訳す」の欄に書いている Python のプログラム（同じ理由）
    kamokub:playground:runs   … 今日、無料で実行した回数（{ date, count }。shared/playground-limit.ts）

  ■ サーバーには送りません
    どれも、このブラウザの中にだけ置きます。利用者が書いたプログラムを、サーバーに送ることはありません。

  ■ 注意
    ・プライベートブラウズなどで保存が禁止されていると、localStorage は例外（エラー）を出します。
      保存できなくても画面は動くよう、読み書きはすべて try/catch（例外を受け止める書き方）で囲みます。
    ・ここに保存した値は、利用者が開発者ツールで自由に書き換えられます。
      回数は、読むたびに sanitizeRunCount で形を確かめ、おかしければ 0 回として扱います。
      書き換えれば回数を増やせますが、それは承知のうえの「ゆるい制限」です
      （理由は shared/playground-limit.ts の先頭に書いてあります）。
    ・localStorage はブラウザにしかないので、ここの関数は、ブラウザで表示が始まったあと
      （useMounted が true になったあと）か、ボタンを押したときの処理からだけ呼びます。
    ・キーの先頭の "kamokub:" は、このアプリの値だという印です。退会のあとに呼ぶ
      clearAllAppStorage（src/lib/guest-storage.ts）が、この印の付いた値をまとめて消します。
*/

import { sanitizeRunCount, type RunCount } from "../../shared/playground-limit";

/** 書いているプログラムを保存するときの名前（キー） */
const SOURCE_KEY = "kamokub:playground:source";
/** 今日の実行回数を保存するときの名前（キー）。画面の通し確認（tests/e2e/playground.spec.ts）でも使う */
export const RUNS_KEY = "kamokub:playground:runs";

/** 保存するプログラムの長さの上限（文字数）。入力欄の maxLength と同じ値にする */
export const SOURCE_MAX_LENGTH = 20000;

/**
 * 保存してあったプログラムを読む。
 *
 * @returns 保存してあったプログラム。なければ（または読めなければ）null
 */
export function loadSource(): string | null {
  try {
    const saved = window.localStorage.getItem(SOURCE_KEY);
    // 書き換えられて、とても長い文字列になっていても、入力欄の上限までしか使わない
    return saved === null ? null : saved.slice(0, SOURCE_MAX_LENGTH);
  } catch {
    return null;
  }
}

/**
 * 書いているプログラムを保存する。保存できなくても、何もせずに戻る（画面は動き続ける）。
 *
 * @param source 保存するプログラム
 */
export function saveSource(source: string): void {
  try {
    window.localStorage.setItem(SOURCE_KEY, source);
  } catch {
    // 保存できない環境（プライベートブラウズなど）。次に開いたときに戻らないだけなので、そのままにする
  }
}

/** 「Python から訳す」の欄に書いている Python のプログラムを保存するときの名前（キー） */
const PYTHON_KEY = "kamokub:playground:python";

/**
 * 保存してあった Python のプログラムを読む。
 * 擬似言語のプログラム（loadSource）とは別のキーに保存します。片方を書き換えても、もう片方が消えないようにするためです。
 *
 * @returns 保存してあった Python のプログラム。なければ（または読めなければ）null
 */
export function loadPythonSource(): string | null {
  try {
    const saved = window.localStorage.getItem(PYTHON_KEY);
    return saved === null ? null : saved.slice(0, SOURCE_MAX_LENGTH);
  } catch {
    return null;
  }
}

/**
 * 書いている Python のプログラムを保存する。保存できなくても、何もせずに戻る。
 *
 * @param source 保存する Python のプログラム
 */
export function savePythonSource(source: string): void {
  try {
    window.localStorage.setItem(PYTHON_KEY, source);
  } catch {
    // 保存できない環境。次に開いたときに戻らないだけなので、そのままにする
  }
}

/**
 * 今日の実行回数を読む（おかしな値は、安全な値に直す）。
 *
 * @param today 今日の日付（日本の日付。"YYYY-MM-DD"）
 * @returns 今日の分の回数。保存がない・読めない・日付が違うときは 0 回
 */
export function loadRunCount(today: string): RunCount {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(RUNS_KEY);
  } catch {
    // 読めないときは、保存がないのと同じに扱う
  }
  return sanitizeRunCount(raw, today);
}

/**
 * 今日の実行回数を保存する。保存できなくても、何もせずに戻る。
 *
 * @param count 保存する値（shared/playground-limit.ts の recordRun の結果）
 */
export function saveRunCount(count: RunCount): void {
  try {
    window.localStorage.setItem(RUNS_KEY, JSON.stringify(count));
  } catch {
    // 保存できない環境では、画面を開いている間だけ数える（PlaygroundScreen が、最後の値を覚えている）
  }
}
