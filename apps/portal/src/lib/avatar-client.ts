/*
  ================================================================
  自分のアイコンの画像を、ブラウザで小さくして送る・読む（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
  ================================================================
  ■ 送る前に、ブラウザで小さくする（shrinkToAvatar）
    選んだ写真は、そのままだと数 MB あることも多いので、ブラウザの canvas（絵を描ける板）に
    「まん中の正方形」を 256×256 で描き直してから、WebP（だめなら JPEG）にして送ります。
      - 送る量が数十 KB に減る（API の上限は 150KB）
      - 描き直すので、写真に入っている撮影の場所（位置情報）などの情報は送られない
  ■ 読む（fetchMyAvatar）
    API の getMyAvatar が、本人の画像を base64 で返します。画面は data: の URL にして <img> に出します。
    ホームとマイページの両方で使うので、1度読んだら、このページを開いているあいだは覚えておきます（cache）。

  セキュリティ：だれの画像かは API がログインの印で決めます（画面から ID は送らない）。形式・大きさ・中身も API が確かめます。
*/

import { callApi } from "@study-shiken/ui/api/client";

import { AVATAR_MAX_BYTES, AVATAR_SIZE } from "../../../fe/shared/avatar";

/** API が返す画像 */
export type AvatarData = { mime: string; data: string; updatedAt: string };

/** 1度読んだ画像（undefined ＝ まだ読んでいない） */
let cache: AvatarData | null | undefined;

/**
 * 画像を表示に使う URL（data: の URL）にする。
 *
 * @param a 画像
 */
export function avatarSrc(a: AvatarData): string {
  return `data:${a.mime};base64,${a.data}`;
}

/**
 * 本人の画像を読む（1度読んだら覚えておく）。
 *
 * @returns 画像。選んでいなければ null
 */
export async function fetchMyAvatar(): Promise<AvatarData | null> {
  if (cache !== undefined) return cache;
  const r = await callApi<{ avatar: AvatarData | null }>("getMyAvatar");
  cache = r.avatar;
  return cache;
}

/**
 * Blob（ファイルの中身）を base64 の文字にする。
 * FileReader ＝ ブラウザでファイルの中身を読む道具。readAsDataURL は「data:形式;base64,中身」の形で返すので、「,」のあとを使う。
 *
 * @param blob 中身
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("画像を読めませんでした。"));
    reader.readAsDataURL(blob);
  });
}

/**
 * canvas の絵を、指定した形式の Blob にする（toBlob はあとで結果を渡す形なので、Promise にくるむ）。
 *
 * @param canvas 描いた板
 * @param type 形式
 * @param quality 画質（0〜1）
 */
function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * 選んだ写真を、まん中の正方形で 256×256 に小さくする。
 * WebP にできないブラウザ（toBlob が PNG を返すもの）では JPEG にします。大きすぎれば画質を下げてやり直します。
 *
 * @param file 選んだファイル
 * @returns 送る形式と中身（base64）
 * @throws Error 画像として読めない・小さくできないとき（message は画面に出してよい日本語の文）
 */
export async function shrinkToAvatar(file: File): Promise<{ mime: string; data: string }> {
  let bitmap: ImageBitmap;
  try {
    // createImageBitmap ＝ ファイルを絵として読む関数。スマホの写真の向き（縦横）も直して読む
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("画像として読めませんでした。写真や画像のファイルを選んでください。");
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("この端末では画像を小さくできませんでした。");
  // まん中の正方形（side×side）を切り出して、256×256 に描く
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.5]) {
    let blob = await toBlob(canvas, "image/webp", quality);
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= AVATAR_MAX_BYTES) return { mime: blob.type, data: await blobToBase64(blob) };
  }
  throw new Error("画像を小さくできませんでした。別の画像を選んでください。");
}

/**
 * 画像を保存する（覚えている画像も置きかえる）。
 *
 * @param input 形式と中身（shrinkToAvatar の結果）
 * @returns 保存したあとの画像
 */
export async function saveMyAvatar(input: { mime: string; data: string }): Promise<AvatarData | null> {
  const r = await callApi<{ avatar: AvatarData | null }>("updateAvatar", input);
  cache = r.avatar;
  return cache;
}

/** 画像を消す（覚えている画像も消す） */
export async function deleteMyAvatar(): Promise<void> {
  await callApi("deleteAvatar");
  cache = null;
}
