/*
  ================================================================
  自分のアイコンの画像を読む・保存する・消す（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
  ================================================================
  操作（どれもログインが必要。ゲストは 401）：
    POST /v1/getMyAvatar     {}               … 本人の画像を返す：{ avatar: { mime, data（base64）, updatedAt } | null }
    POST /v1/updateAvatar    { mime, data }   … 本人の画像を置きかえる（data は base64）。返すものは getMyAvatar と同じ形
    POST /v1/deleteAvatar    {}               … 本人の画像を消す：{ avatar: null }

  ■ 置き場所は R2（2026-12-14 開発者の決定「R2 に」）
    R2 ＝ Cloudflare のファイルの置き場所。画像のような「ファイル」は、記録の表（D1）より R2 に置くほうが向いています
    （表が大きくならない・あとで画像を増やしても D1 の容量を使わない）。
    バケット（入れ物）は本番 study-shiken-avatar・dev study-shiken-avatar-dev（cloudflare.config.ts の AVATARS）。
    ファイルの名前は avatar/<利用者の ID>（1人1つ。保存するたびに上書き）。
    はじめは D1 の表 UserAvatar に置いていました（migrations/0006）。その表は使わなくなりましたが、
    migrations は「足すだけ」の決まりなので、表は消さずに残しています（退会のときは、念のため表の行も消す）。

  ■ 公開の URL を作らない理由
    画像は「本人だけが見る」決まりなので、バケットは公開しません（だれでも開ける URL を作らない）。
    ログインの印で本人を確かめてから、API が R2 から読んで中身を JSON で返し、画面は data: の URL
    （中身を URL の中に入れる書き方）で表示します。

  ■ セキュリティ
    - だれの画像かは、ログインの印から取り出した ID だけで決めます（本文の userId などは読まない）。
      ファイルの名前も、その ID からだけ作ります（画面から届いた名前は使わない。他人のファイルを読めないように）。
    - 形式（WebP・JPEG・PNG だけ）・大きさ（150KB まで）・中身の先頭の目印が形式と合うかを、保存する前に必ず確かめます
      （shared/avatar.ts の parseAvatarInput）。画像のふりをした HTML などを置かせないためです。
    - 返すときも、保存のときに確かめた形式の名前だけを付けます。
*/

import { Hono } from "hono";

import { encodeBase64, parseAvatarInput } from "../../../fe/shared/avatar";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { userInput } from "../lib/errors";
import { readBody } from "../lib/request";

export const avatarRoutes = new Hono<AppEnv>();

/** 画像を送る操作の本文の上限（文字数）。150KB の画像を base64 にすると約 20 万文字になるので、それより少し大きく */
const MAX_AVATAR_BODY_LENGTH = 220_000;

/** 画面に返す画像の形 */
type AvatarView = { mime: string; data: string; updatedAt: string };

/**
 * 本人の画像の、R2 の中でのファイルの名前。
 *
 * @param userId 本人の ID（ログインの印から取り出したもの）
 */
export function avatarKey(userId: string): string {
  return `avatar/${userId}`;
}

/**
 * 本人の画像を R2 から読む。
 *
 * @param bucket アイコンのバケット
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 画像（base64 にしたもの）。なければ null
 */
async function readAvatar(bucket: R2Bucket, userId: string): Promise<AvatarView | null> {
  const obj = await bucket.get(avatarKey(userId));
  if (!obj) return null;
  const bytes = new Uint8Array(await obj.arrayBuffer());
  return {
    mime: obj.httpMetadata?.contentType ?? "image/webp",
    data: encodeBase64(bytes),
    updatedAt: obj.customMetadata?.updatedAt ?? obj.uploaded.toISOString(),
  };
}

avatarRoutes.post("/getMyAvatar", async (c) => {
  return c.json({ avatar: await readAvatar(c.env.AVATARS, userIdOf(c)) });
});

avatarRoutes.post("/updateAvatar", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c, MAX_AVATAR_BODY_LENGTH);
  // 1. 形式・大きさ・中身を確かめる（合わなければ 400。このとき何も書かない）
  const { mime, bytes } = userInput(() => parseAvatarInput({ mime: body.mime, data: body.data }));
  // 2. 置きかえる（同じ名前で書くと上書きになる）。形式は確かめた値だけを付ける
  await c.env.AVATARS.put(avatarKey(userId), bytes, {
    httpMetadata: { contentType: mime },
    customMetadata: { updatedAt: nowIso(new Date()) },
  });
  return c.json({ avatar: await readAvatar(c.env.AVATARS, userId) });
});

avatarRoutes.post("/deleteAvatar", async (c) => {
  await c.env.AVATARS.delete(avatarKey(userIdOf(c)));
  return c.json({ avatar: null });
});
