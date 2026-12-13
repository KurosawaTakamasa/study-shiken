/*
  ================================================================
  本人の設定（受験日・文字の大きさ）を読む・保存する（Cloudflare 移行の CF-2）
  ================================================================
  今の Lambda updateMySettings（apps/fe/amplify/functions/update-my-settings/handler.ts）と、
  画面が AppSync から直接読んでいた UserSettings の読み込みを、D1 に書き直したものです。
  API の土台（CF-2）の見本として、最初に移しました。ほかの操作も同じ形で移します（CF-4・CF-5）。

  操作：
    POST /v1/getMySettings     … 本人の設定を返す（まだ保存していなければ、両方 null）
    POST /v1/updateMySettings  … 受け取った項目だけを保存して、保存後の設定を返す
    POST /v1/updateFontScale   … 今の画面の呼び名に合わせた別名（中身は updateMySettings と同じ）

  ■ 「送らなかった」と「null を送った」を区別する
    受験日はマイページから、文字の大きさは解答画面から、別々に保存します。そのため「送らなかった項目」は
    今の値のまま残し、「null を送った項目」は消します。
    今の AppSync では、送らなかった引数も null として届くので、API を2つに分けていました。
    この API は JSON の本文をそのまま受け取るので、「その名前が本文にあるか（in 演算子）」で区別できます。

  ■ セキュリティ
    だれの設定かは、ログインの印から取り出した ID だけで決めます（画面から userId や id は受け取らない）。
    値の範囲は、今までと同じ apps/fe/shared/my-stats.ts の parseExamDate・parseFontScale で、
    サーバー側で必ず確かめます（API は画面を通さずに呼ぶこともできるため）。
*/

import { type Context, Hono } from "hono";

import { parseExamDate, parseFontScale } from "../../../fe/shared/my-stats";
import type { MySettings } from "../../../fe/shared/types/mypage";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { userInput } from "../lib/errors";
import { readBody } from "../lib/request";

export const settingsRoutes = new Hono<AppEnv>();

/**
 * 本人の設定を表から読む。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @returns { examDate, fontScale }（設定していない項目は null）
 */
async function readSettings(db: D1Database, userId: string): Promise<MySettings> {
  const row = await db
    .prepare("SELECT examDate, fontScale FROM UserSettings WHERE id = ?")
    .bind(userId)
    .first<MySettings>();
  return { examDate: row?.examDate ?? null, fontScale: row?.fontScale ?? null };
}

settingsRoutes.post("/getMySettings", async (c) => {
  return c.json(await readSettings(c.env.DB, userIdOf(c)));
});

/**
 * 受け取った項目だけを保存する（updateMySettings・updateFontScale の共通の処理）。
 *   1. 送られてきた項目の値を確かめる（両方を先に確かめてから書くので、片方だけ保存されることはない）
 *   2. 行がなければ作り、あれば送られてきた項目だけを書き換える
 *   3. 保存したあとの設定を返す
 */
settingsRoutes.post("/updateMySettings", updateSettings);
settingsRoutes.post("/updateFontScale", updateSettings);

async function updateSettings(c: Context<AppEnv>) {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const now = new Date();

  // 1. 値を確かめる。範囲の外などは 400 で断り、このとき何も保存しない
  const hasExamDate = "examDate" in body;
  const hasFontScale = "fontScale" in body;
  const examDate = hasExamDate ? userInput(() => parseExamDate(body.examDate, now)) : null;
  const fontScale = hasFontScale ? userInput(() => parseFontScale(body.fontScale)) : null;

  /*
    2. 行がなければ作り、あれば書き換える（INSERT … ON CONFLICT DO UPDATE ＝「作る、ただし同じ id がもうあれば書き換える」）。
       送らなかった項目は、CASE で「今の値（UserSettings.〜）のまま」にします。
       ?2・?4 は「その項目を送ったか」（1 か 0）、?3・?5 は送られてきた値です。
  */
  const at = nowIso(now);
  await c.env.DB.prepare(
    `INSERT INTO UserSettings (id, userId, examDate, fontScale, createdAt, updatedAt)
     VALUES (?1, ?1, ?3, ?5, ?6, ?6)
     ON CONFLICT (id) DO UPDATE SET
       examDate  = CASE WHEN ?2 THEN ?3 ELSE UserSettings.examDate END,
       fontScale = CASE WHEN ?4 THEN ?5 ELSE UserSettings.fontScale END,
       updatedAt = ?6`,
  )
    .bind(userId, hasExamDate ? 1 : 0, examDate, hasFontScale ? 1 : 0, fontScale, at)
    .run();
  /*
    基本情報のサイトで受験日を変えたら、入口の「試験ごとの受験日」の基本情報の行（ExamDate）を消す（2026-12-14）。
    入口は、基本情報の行がないときに UserSettings.examDate を読むので（routes/exam-dates.ts の readExamDates）、
    こうすると、どちらで変えても同じ受験日が見えます。
  */
  if (hasExamDate) {
    await c.env.DB.prepare("DELETE FROM ExamDate WHERE userId = ? AND exam = 'fe'").bind(userId).run();
  }

  // 3. 保存したあとの設定を返す（片方だけを送ったときも、もう片方の今の値を返す）
  return c.json(await readSettings(c.env.DB, userId));
}
