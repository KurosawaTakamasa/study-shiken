/*
  ================================================================
  自分のアイコンの画像を読む・保存する・消す（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
  ================================================================
  操作（どれもログインが必要。ゲストは 401）：
    POST /v1/getMyAvatar     {}               … 本人の画像を返す：{ avatar: { mime, data（base64）, updatedAt } | null }
    POST /v1/updateAvatar    { mime, data }   … 本人の画像を置きかえる（data は base64）。返すものは getMyAvatar と同じ形
    POST /v1/deleteAvatar    {}               … 本人の画像を消す：{ avatar: null }

  ■ 公開の URL を作らない理由
    画像は「本人だけが見る」決まり（開発者の回答）なので、だれでも開ける URL（R2 の公開のバケットなど）には置きません。
    ログインの印で本人を確かめてから、中身を JSON で返し、画面は data: の URL（中身を URL の中に入れる書き方）で表示します。

  ■ セキュリティ
    - だれの画像かは、ログインの印から取り出した ID だけで決めます（本文の userId などは読まない）。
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
 * 本人の画像を読む。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 画像（base64 にしたもの）。なければ null
 */
async function readAvatar(db: D1Database, userId: string): Promise<AvatarView | null> {
  const row = await db
    .prepare("SELECT mime, data, updatedAt FROM UserAvatar WHERE userId = ?")
    .bind(userId)
    .first<{ mime: string; data: ArrayBuffer | number[]; updatedAt: string }>();
  if (!row) return null;
  // D1 は BLOB を ArrayBuffer（手元のテストの環境では数の配列のこともある）で返すので、どちらでも Uint8Array にそろえる
  const bytes = row.data instanceof ArrayBuffer ? new Uint8Array(row.data) : Uint8Array.from(row.data);
  return { mime: row.mime, data: encodeBase64(bytes), updatedAt: row.updatedAt };
}

avatarRoutes.post("/getMyAvatar", async (c) => {
  return c.json({ avatar: await readAvatar(c.env.DB, userIdOf(c)) });
});

avatarRoutes.post("/updateAvatar", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c, MAX_AVATAR_BODY_LENGTH);
  // 1. 形式・大きさ・中身を確かめる（合わなければ 400。このとき何も書かない）
  const { mime, bytes } = userInput(() => parseAvatarInput({ mime: body.mime, data: body.data }));
  // 2. 置きかえる（なければ作る）
  const at = nowIso(new Date());
  await c.env.DB.prepare(
    `INSERT INTO UserAvatar (userId, mime, data, updatedAt) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT (userId) DO UPDATE SET mime = ?2, data = ?3, updatedAt = ?4`,
  )
    .bind(userId, mime, bytes, at)
    .run();
  return c.json({ avatar: await readAvatar(c.env.DB, userId) });
});

avatarRoutes.post("/deleteAvatar", async (c) => {
  await c.env.DB.prepare("DELETE FROM UserAvatar WHERE userId = ?").bind(userIdOf(c)).run();
  return c.json({ avatar: null });
});
