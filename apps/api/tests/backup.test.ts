/*
  週1回の D1 の控え（src/scheduled/backup.ts）と、控えからの戻し（scripts/migrate/restore-backup.ts）のテスト。
  確かめること：
    - 記録の表と利用者・パスワードの表を控え、ログインの印（session）は控えない
    - 控えは gzip で、日本の日付の名前。35日より古い控えは消し、新しいものは残す
    - 控えから作った SQL を空の D1 に流すと、同じ中身に戻る
    - 定期実行の時刻で振り分けられる
*/

import { gunzipSync } from "node:zlib";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { restoreStatements } from "../scripts/migrate/restore-backup";
import { CRON_WEEKLY_BACKUP, runScheduled } from "../src/scheduled";
import { backupD1, type BackupFile } from "../src/scheduled/backup";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
const AT = "2026-12-01T00:00:00.000Z";

beforeAll(async () => {
  api = await setupApi();
  await api.db.batch([
    api.db.prepare(`INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, role) VALUES ('u1', '', 'a@example.com', 1, ?, ?, 'user')`).bind(AT, AT),
    api.db.prepare(`INSERT INTO "account" (id, accountId, providerId, userId, password, createdAt, updatedAt) VALUES ('ac1', 'u1', 'credential', 'u1', 'hash', ?, ?)`).bind(AT, AT),
    api.db.prepare(`INSERT INTO "session" (id, expiresAt, token, createdAt, updatedAt, userId) VALUES ('s1', ?, 'tok', ?, ?, 'u1')`).bind(AT, AT, AT),
    api.db.prepare(`INSERT INTO UserSettings (id, userId, fontScale, createdAt, updatedAt) VALUES ('u1', 'u1', 120, ?, ?)`).bind(AT, AT),
    api.db
      .prepare(`INSERT INTO StudyDiary (id, userId, date, memo, createdAt, updatedAt) VALUES ('u1#2026-12-01', 'u1', '2026-12-01', 'it''s 復習', ?, ?)`)
      .bind(AT, AT),
  ]);
});
afterAll(async () => {
  await api.dispose();
});

/** R2 の控えを読んで中身に戻す */
async function readBackup(key: string): Promise<BackupFile> {
  const obj = await api.env.BACKUP.get(key);
  if (!obj) throw new Error("控えがありません");
  return JSON.parse(gunzipSync(Buffer.from(await obj.arrayBuffer())).toString("utf8")) as BackupFile;
}

describe("週1回の D1 の控え", () => {
  it("記録と利用者・パスワードを控え、ログインの印は控えない", async () => {
    const r = await backupD1(api.env.DB, api.env.BACKUP, new Date("2026-12-06T19:00:00Z")); // 日本の 12/7 4:00
    expect(r.key).toBe("d1/2026-12-07.json.gz");
    const file = await readBackup(r.key);
    expect(file.tables.user).toHaveLength(1);
    expect(file.tables.account).toHaveLength(1);
    expect(file.tables.UserSettings).toEqual([expect.objectContaining({ id: "u1", fontScale: 120 })]);
    expect(file.tables).not.toHaveProperty("session");
  });

  it("35日より古い控えは消し、新しいものは残す", async () => {
    await api.env.BACKUP.put("d1/2026-10-01.json.gz", "old");
    await api.env.BACKUP.put("d1/2026-11-30.json.gz", "recent");
    const r = await backupD1(api.env.DB, api.env.BACKUP, new Date("2026-12-13T19:00:00Z"));
    expect(r.deleted).toEqual(["d1/2026-10-01.json.gz"]);
    const keys = (await api.env.BACKUP.list({ prefix: "d1/" })).objects.map((o) => o.key);
    expect(keys).toEqual(["d1/2026-11-30.json.gz", "d1/2026-12-07.json.gz", "d1/2026-12-14.json.gz"]);
  });

  it("控えから空の D1 に戻すと、同じ中身になる", async () => {
    const file = await readBackup("d1/2026-12-14.json.gz");
    const empty = await setupApi();
    try {
      for (const sql of restoreStatements(file)) await empty.db.prepare(sql).run();
      expect(await empty.db.prepare("SELECT memo FROM StudyDiary").first()).toEqual({ memo: "it's 復習" });
      expect(await empty.db.prepare(`SELECT password FROM "account" WHERE userId = 'u1'`).first()).toEqual({ password: "hash" });
    } finally {
      await empty.dispose();
    }
  });

  it("定期実行の時刻で振り分けられる", async () => {
    await expect(runScheduled(CRON_WEEKLY_BACKUP, api.env, { mailer: async () => {} })).resolves.toBeUndefined();
  });
});
