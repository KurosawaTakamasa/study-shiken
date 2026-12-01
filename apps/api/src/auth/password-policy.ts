/*
  ================================================================
  パスワードの決まり（Cloudflare 移行の CF-3）
  ================================================================
  今の Cognito の決まりと同じにします（2026-12-02 に読むだけの操作で確認：8文字以上で、英大文字・英小文字・数字・記号を
  それぞれ1つ以上）。移った人が「前のパスワードが使えない」と困らないように、また画面の説明を変えずに済むように、そろえています。
  Better Auth は長さしか確かめないので、残りはここで確かめます（auth/index.ts のフックから呼ぶ）。
*/

/**
 * パスワードが決まりに合っているかを確かめる。
 *
 * @param value 受け取ったパスワード
 * @returns 合っていなければ、画面に出す説明。合っていれば null
 */
export function checkPasswordPolicy(value: unknown): string | null {
  const message = "パスワードは8文字以上で、英大文字・英小文字・数字・記号をそれぞれ1つ以上入れてください";
  if (typeof value !== "string" || value.length < 8 || value.length > 128) return message;
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value)) return message;
  // 記号：英数字と空白以外の、目に見える ASCII の文字（Cognito の記号の一覧とほぼ同じ）
  if (!/[!-/:-@[-`{-~]/.test(value)) return message;
  return null;
}
