/*
  ================================================================
  共通テスト（情報Ⅰ・生物）の記録を、アカウントに保存する・読み込む（G-6。docs/spec/17-growth.md 4-5）
  ================================================================
  情報Ⅰ・生物のサイトは、ログインなしで使え、記録は端末の中（localStorage）にだけあります。
  ログインしている人が「アカウントに保存」を押したときだけ、その記録を D1 の KyotsuRecord の表に写し、
  「アカウントから読み込む」で、別の端末（またはブラウザのデータを消したあとの同じ端末）に入れ直せるようにします。
  自動では同期しません（画面の部品 packages/ui/src/AccountSyncPanel.tsx の説明）。

  操作（この API のほかの操作と同じく POST /v1/<操作の名前>。引数は JSON の本文）
    getKyotsuRecords  { site }           → { site, savedAt, records: { キー: 中身 }, counts }
    saveKyotsuRecords { site, records }  → { site, savedAt, counts }
      site    … "joho1" か "bio"
      records … localStorage のキー → 中身（G-1 の書き出しのファイルの data と同じ形）
      savedAt … 最後に保存した日時（ISO 8601。まだ保存していなければ null）
      counts  … キーごとの数（「回の記録 12件」などの表示に使う）
  決まり（受け付けるサイト・キー・大きさ・中身の確かめ方・合わせ方）は lib/kyotsu.ts にあります。

  ■ 本人の分だけ（セキュリティ）
    だれの記録を読み書きするかは、ログインの印から取り出した ID（userIdOf）だけで決めます。
    本文に userId が入っていても読みません。画面から届いた ID を信じると、他人の ID を書いて送るだけで、
    その人の記録を読んだり書きかえたりできてしまうためです（CLAUDE.md のルール2）。
    ログインしていなければ、userIdOf が 401 で断ります（記録を確かめる前に断る）。
*/

import { Hono } from "hono";

import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { MAX_KYOTSU_BODY_LENGTH, mergeForSave, parseIncoming, specFor, toResponse } from "../lib/kyotsu";
import { readBody } from "../lib/request";

export const kyotsuRoutes = new Hono<AppEnv>();

/**
 * 本人の、そのサイトの記録の行をすべて読む。
 *
 * @param db D1
 * @param userId ログインの印から取り出した ID
 * @param site サイト
 */
async function readRows(db: D1Database, userId: string, site: string) {
  const { results } = await db
    .prepare('SELECT "key" AS key, payload, updatedAt FROM KyotsuRecord WHERE userId = ? AND site = ?')
    .bind(userId, site)
    .all<{ key: string; payload: string; updatedAt: string }>();
  return results;
}

/**
 * 行の中で、いちばん新しい保存の日時を返す（ISO 8601 の文字列は、文字のまま比べても時刻の順になる）。
 *
 * @param rows 表の行
 * @returns 日時。行がなければ null
 */
function latest(rows: readonly { updatedAt: string }[]): string | null {
  return rows.reduce<string | null>((max, r) => (max === null || r.updatedAt > max ? r.updatedAt : max), null);
}

kyotsuRoutes.post("/getKyotsuRecords", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const { site, spec } = specFor(body.site);
  const rows = await readRows(c.env.DB, userId, site);
  return c.json({ site, savedAt: latest(rows), ...toResponse(spec, rows) });
});

kyotsuRoutes.post("/saveKyotsuRecords", async (c) => {
  const userId = userIdOf(c);
  // 記録をまとめて送るので、本文の上限をほかの操作より大きくする（大きさの正しい確かめは parseIncoming・mergeForSave）
  const body = await readBody(c, MAX_KYOTSU_BODY_LENGTH);
  const { site, spec } = specFor(body.site);
  const incoming = parseIncoming(spec, body.records);

  const db = c.env.DB;
  const stored = new Map((await readRows(db, userId, site)).map((r) => [r.key, r.payload]));
  const { writes, counts } = mergeForSave(spec, stored, incoming);

  const savedAt = nowIso();
  /*
    INSERT … ON CONFLICT DO UPDATE ＝ 行がなければ足し、主キー（userId・site・key）が同じ行がすでにあれば、その行を書きかえる（upsert）。
    キーごとの文を batch でまとめて流すので、途中で失敗したら全部取り消される（一部のキーだけ新しくなる、ということがない）。
  */
  await db.batch(
    [...writes].map(([key, payload]) =>
      db
        .prepare(
          'INSERT INTO KyotsuRecord (userId, site, "key", payload, updatedAt) VALUES (?, ?, ?, ?, ?) ' +
            'ON CONFLICT (userId, site, "key") DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt',
        )
        .bind(userId, site, key, payload, savedAt),
    ),
  );
  return c.json({ site, savedAt, counts });
});
