/*
  ================================================================
  用語を覚えた記録（この端末の localStorage にだけ保存）
  ================================================================
  このアプリはログインなしで使う形なので、用語の記録もサーバーに送らず、ブラウザの中（localStorage）にだけ残します
  （docs/spec/11-biology.md 0章。解いた結果の記録 src/lib/history.ts と同じ考え方）。
  画面にも「この端末の中だけに保存」と書きます。

  ■ 保存するもの
    用語ごとに、箱の番号・次に出す時刻・覚えていた回数／いなかった回数・最後に見た時刻だけ
    （packages/bio-core/src/spaced.ts の CardRecord）。名前などの個人の情報は入れません。

  ■ 読み書きが失敗することがある
    プライベートブラウズや、サイトのデータを保存しない設定では、localStorage が使えずエラーになることがあります。
    覚える機能そのものは記録がなくても使えるので、失敗しても画面は止めず、「保存できなかった」とだけ伝えます（try/catch で包む）。

  ■ 形が変わったら
    保存の形を変えるときは、名前の版（-v1）を上げます。古い形を新しい形として読んで、画面が壊れないようにするためです。
*/

import { sanitizeProgress, type Progress } from "@study-shiken/bio-core/spaced";

/** localStorage の項目の名前 */
export const WORDS_KEY = "study-shiken-bio-words-v1";

/**
 * 保存されていた文字を、記録として読む（純粋な関数。localStorage がなくても単体テストできる）。
 *
 * @param raw localStorage から読んだ文字（なければ null）
 * @param known 今のデータにある用語の slug（ない用語の記録は捨てる）
 */
export function parseProgress(raw: string | null, known?: ReadonlySet<string>): Progress {
  if (!raw) return {};
  try {
    return sanitizeProgress(JSON.parse(raw), known);
  } catch {
    return {};
  }
}

/**
 * この端末の記録を読む（ブラウザの中だけで呼ぶ）。
 *
 * @param known 今のデータにある用語の slug
 * @returns 記録。読めなければ空
 */
export function readProgress(known?: ReadonlySet<string>): Progress {
  try {
    return parseProgress(window.localStorage.getItem(WORDS_KEY), known);
  } catch {
    return {};
  }
}

/**
 * この端末に記録を保存する（ブラウザの中だけで呼ぶ）。
 *
 * @param progress 保存する記録（すべて）
 * @returns 保存できたら true
 */
export function writeProgress(progress: Progress): boolean {
  try {
    window.localStorage.setItem(WORDS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/**
 * この端末の用語の記録をすべて消す。
 *
 * @returns 消せたら true
 */
export function clearProgress(): boolean {
  try {
    window.localStorage.removeItem(WORDS_KEY);
    return true;
  } catch {
    return false;
  }
}
