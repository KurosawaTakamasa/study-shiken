/*
  ================================================================
  擬似言語を動かす画面（/playground）の、1日の実行回数の数え方
  ================================================================
  開発者の決定（2026-11-15）
    ・だれでも無料で使える（ログイン不要）。ただし、無料で実行できるのは1日5回まで
    ・有料会員は、何回でも実行できる
    ・「1日」は日本の日付（shared/date.ts の jstDate）で区切る。日付が変わったら 0 回に戻る
    ・回数はブラウザ（localStorage ＝ ブラウザを閉じても残る保存場所）で数える

  ■ なぜサーバーではなくブラウザで数えるのか
    ブラウザのデータを消すと数え直しになる「ゆるい制限」です。それを承知のうえで、こうしています。
      1. 擬似言語を実行するプログラム（shared/pseudo/）そのものが、ブラウザに届いています。
         サーバーで回数を数えても、開発者ツールを使えば実行そのものは止められません。
      2. この制限で守っているのは、有料の問題や正解ではありません（それらは必ずサーバーで判定します）。
         目的は「たくさん使う人に、有料プランを案内すること」なので、厳密でなくてかまいません。
      3. サーバーで数えるには、ログインしていない人を見分けるしくみ（IP アドレスなど）と、
         データベースへの書き込みが要り、費用と個人情報の扱いが増えます。

  ■ このファイルの役割
    「保存されていた値」と「今日の日付」を受け取って、残りの回数や、次に保存する値を返すだけの
    「純粋な関数」です。純粋な関数 ＝ 同じ値を渡せば必ず同じ結果を返し、外のもの（localStorage・時計・
    データベース）に触れない関数。時計や保存場所に触れないので、単体テストで日付の境目を確かめやすくなります。
    localStorage の読み書きは、画面側（src/app/playground/PlaygroundScreen.tsx）が行います。
*/

/** 無料で実行できる回数（1日あたり） */
export const FREE_RUNS_PER_DAY = 5;

/**
 * 保存する形。
 *   date  … 数えた日（日本の日付。"YYYY-MM-DD"）
 *   count … その日に実行した回数
 */
export type RunCount = { date: string; count: number };

/** "YYYY-MM-DD" の形かどうかを確かめる正規表現（正規表現 ＝ 文字の並び方の決まりを書いたもの） */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * localStorage から読んだ文字列を、安全な値（RunCount）に直す。
 *
 * localStorage の中身は、利用者が開発者ツールで自由に書き換えられますし、古い版のアプリが
 * 別の形で保存しているかもしれません。おかしな値をそのまま計算に使うと、残り回数が「NaN回」に
 * なったり、画面が止まったりするので、読んだ直後にここで形を確かめます。
 *
 * 次のときは「今日は、まだ 0 回」として扱います。
 *   ・何も保存されていない（null）
 *   ・JSON として読めない（壊れている）
 *   ・date が "YYYY-MM-DD" の形でない、count が 0 以上の整数でない
 *   ・date が今日でない（きのう以前 ＝ 日付が変わった。あした以降 ＝ パソコンの時計を変えた、など）
 * 回数が上限より多いときは、上限に丸めます（残り回数がマイナスにならないように）。
 *
 * @param raw localStorage から読んだ文字列（なければ null）
 * @param today 今日の日付（日本の日付。"YYYY-MM-DD"）
 * @returns 今日の分の回数（date はいつも today）
 */
export function sanitizeRunCount(raw: string | null, today: string): RunCount {
  const fresh: RunCount = { date: today, count: 0 };
  if (raw === null) return fresh;

  let parsed: unknown; // unknown ＝「何が入っているか分からない」ことを表す型。使う前に確かめる必要がある
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fresh; // 壊れた JSON
  }
  if (typeof parsed !== "object" || parsed === null) return fresh;

  const { date, count } = parsed as { date?: unknown; count?: unknown };
  if (typeof date !== "string" || !DATE_PATTERN.test(date)) return fresh;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return fresh;
  // "YYYY-MM-DD" は、文字として比べるだけで日付の前後が分かる。今日でなければ数え直す
  if (date !== today) return fresh;

  return { date: today, count: Math.min(count, FREE_RUNS_PER_DAY) };
}

/**
 * 今日の残りの回数を返す。
 *
 * @param saved 保存されていた回数（sanitizeRunCount を通したもの）
 * @param today 今日の日付（日本の日付。"YYYY-MM-DD"）
 * @param premium 有料会員なら true（省略時は false）
 * @returns 残りの回数（0 以上）。有料会員は Infinity（無限大 ＝ 制限なし）
 */
export function remainingRuns(saved: RunCount, today: string, premium = false): number {
  if (premium) return Infinity;
  // 保存されていた日が今日でなければ、今日はまだ 0 回（日付が変わったら数え直す）
  const used = saved.date === today ? saved.count : 0;
  return Math.max(0, FREE_RUNS_PER_DAY - used);
}

/**
 * 1回実行したあとに保存する値を返す（もとの値は書き換えず、新しい値を作って返す）。
 *
 * @param saved 保存されていた回数
 * @param today 今日の日付（日本の日付。"YYYY-MM-DD"）
 * @returns 今日の分に 1 回足した値。保存されていた日が今日でなければ、1 回から数え始める
 */
export function recordRun(saved: RunCount, today: string): RunCount {
  const used = saved.date === today ? saved.count : 0;
  return { date: today, count: Math.min(used + 1, FREE_RUNS_PER_DAY) };
}

/**
 * 残りの回数を、画面に出す文にする。
 *
 * @param remaining remainingRuns の結果
 * @returns 例：「今日の残り：3回」。有料会員（Infinity）なら「有料会員：回数の制限なし」
 */
export function remainingLabel(remaining: number): string {
  return remaining === Infinity ? "有料会員：回数の制限なし" : `今日の残り：${remaining}回`;
}
