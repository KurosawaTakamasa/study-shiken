import { Hono } from "hono";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { ApiError } from "../lib/errors";
import { readBody } from "../lib/request";
import { recordStudyDaySafely } from "../lib/streak";

export const smeRoutes = new Hono<AppEnv>();

// 採点は入口のアプリのサーバー（/api/sme/grade）で行うが、正誤はブラウザを通って届くので書き換えられる。成績証明や権限の判定には使わない。
const question =
  /^(?:k(?:20(?:0[7-9]|1\d|2[0-6])|2023r)-)?(?:keizai|zaimu|keiei|unei|houmu|joho|chusho)-(?:\d{3}|\d{2}-\d+)$/;
smeRoutes.post("/saveSmeHistory", async (c) => {
  const user = userIdOf(c);
  const { account, events } = await readBody(c);
  if (account !== user) throw new ApiError(403, "ログイン先が変わりました。");
  if (!Array.isArray(events) || !events.length || events.length > 250)
    throw new ApiError(400, "保存件数が不正です。");
  const now = new Date();
  const rows = events.map((e) => {
    if (
      !e ||
      typeof e.id !== "string" ||
      !/^[0-9a-f-]{36}$/.test(e.id) ||
      typeof e.q !== "string" ||
      !question.test(e.q) ||
      e.q === "k2021-chusho-24-1" ||
      typeof e.ok !== "boolean" ||
      !Number.isSafeInteger(e.at) ||
      e.at < 0 ||
      e.at > now.getTime() + 300000
    )
      throw new ApiError(400, "解答記録が不正です。");
    return [
      e.id,
      e.q,
      Number(e.ok),
      new Date(Math.min(e.at, now.getTime())).toISOString(),
    ];
  });
  const result = await c.env.DB.prepare(
    `INSERT INTO SmeHistory(userId,eventId,questionId,correct,answeredAt)
    SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]')
    FROM json_each(?) WHERE true ON CONFLICT(userId,eventId) DO NOTHING`,
  )
    .bind(user, JSON.stringify(rows))
    .run();
  if (result.meta.changes) await recordStudyDaySafely(c.env.DB, user, now);
  return c.json({ saved: result.meta.changes });
});

smeRoutes.post("/getSmeHistory", async (c) => {
  const user = userIdOf(c);
  const { results } = await c.env.DB.prepare(
    `SELECT DISTINCT questionId, MAX(answeredAt) OVER (PARTITION BY questionId) AS answeredAt, SUM(correct) OVER (PARTITION BY questionId) AS c, SUM(1-correct) OVER (PARTITION BY questionId) AS w,
    first_value(correct) OVER (PARTITION BY questionId ORDER BY answeredAt DESC,rowid DESC) AS last
    FROM SmeHistory WHERE userId=?`,
  )
    .bind(user)
    .all();
  return c.json({ account: user, results });
});
