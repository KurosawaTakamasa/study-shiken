/*
  ================================================================
  自分のアイコンの画像（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
  ================================================================
  決めたこと（2026-12-14 開発者の回答）：「写真を上げる」。
    自分の画像を選び、ブラウザで丸く見せる正方形に切り抜いて小さく（256×256）してから送る。見えるのは本人だけ。

  ■ 確かめること（API で保存する前に必ず。API は画面を通さずに呼ぶこともできるため）
    - 形式は WebP・JPEG・PNG だけ（AVATAR_MIMES）
    - 大きさは AVATAR_MAX_BYTES まで
    - 中身の先頭の数バイト（「マジックナンバー」＝ファイルの形式ごとに決まった目印）が、名乗った形式と合うこと。
      名乗りだけを信じると、画像のふりをした別のファイル（HTML など）を置かれるおそれがあるためです。
  画像を返すときも、この3つの形式の名前だけを付けて返します（ブラウザに HTML として読ませないため）。

  API（apps/api/src/routes/avatar.ts）と画面（apps/portal）の両方が使うので、ここ（shared）に置きます。
*/

/** 受け付ける画像の形式 */
export const AVATAR_MIMES = ["image/webp", "image/jpeg", "image/png"] as const;
export type AvatarMime = (typeof AVATAR_MIMES)[number];

/** 画像の大きさの上限（バイト）。256×256 の WebP・JPEG なら、ふつう 10〜40KB ほど */
export const AVATAR_MAX_BYTES = 150_000;

/** 画面で切り抜いたあとの、一辺の大きさ（ピクセル） */
export const AVATAR_SIZE = 256;

/**
 * 中身の先頭の目印（マジックナンバー）から、画像の形式を調べる。
 *
 * @param bytes 画像の中身
 * @returns 形式。どれにも合わなければ null
 */
export function detectImageMime(bytes: Uint8Array): AvatarMime | null {
  const at = (i: number) => bytes[i];
  // PNG：89 50 4E 47 0D 0A 1A 0A
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => at(i) === b)) return "image/png";
  // JPEG：FF D8 FF
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  // WebP："RIFF" ＋ 大きさ4バイト ＋ "WEBP"
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/**
 * base64 の文字を、中身のバイトに戻す。
 * atob ＝ base64 の文字を、1文字1バイトの文字に戻す関数（ブラウザにも Cloudflare Workers にもある）。
 *
 * @param data base64 の文字
 * @returns 中身
 * @throws Error base64 として読めないとき
 */
function decodeBase64(data: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new Error("画像の形が正しくありません。");
  const text = atob(data);
  return Uint8Array.from(text, (ch) => ch.charCodeAt(0));
}

/**
 * 画面から届いた画像を確かめる。
 *
 * @param v 届いた値（{ mime, data }。data は base64）
 * @returns 確かめた形式と中身
 * @throws Error 形式・大きさ・中身が合わないとき（message は画面に出してよい日本語の文）
 */
export function parseAvatarInput(v: { mime: unknown; data: unknown }): { mime: AvatarMime; bytes: Uint8Array } {
  if (typeof v.mime !== "string" || !(AVATAR_MIMES as readonly string[]).includes(v.mime)) {
    throw new Error("画像は WebP・JPEG・PNG のどれかにしてください。");
  }
  if (typeof v.data !== "string" || v.data === "") throw new Error("画像がありません。");
  // base64 は中身の約 4/3 倍の長さなので、戻す前に長さで大きすぎるものを断る（大きな文字を戻す手間を省くため）
  if (v.data.length > Math.ceil((AVATAR_MAX_BYTES * 4) / 3) + 4) throw new Error("画像が大きすぎます。");
  const bytes = decodeBase64(v.data);
  if (bytes.length > AVATAR_MAX_BYTES) throw new Error("画像が大きすぎます。");
  if (detectImageMime(bytes) !== v.mime) throw new Error("画像の中身が、形式と合っていません。");
  return { mime: v.mime as AvatarMime, bytes };
}

/**
 * 中身のバイトを base64 の文字にする（API が画面へ返すとき）。
 * btoa ＝ 1文字1バイトの文字を base64 にする関数。大きな配列を一度に String.fromCharCode に渡すと
 * 引数が多すぎて失敗することがあるので、少しずつ文字にします。
 *
 * @param bytes 中身
 * @returns base64 の文字
 */
export function encodeBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
