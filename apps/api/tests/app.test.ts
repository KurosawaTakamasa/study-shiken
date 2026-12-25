/*
  API の土台の結合テスト（CF-2）：表がすべてできること、入口の決まり（404・401・本文の形）、
  思いがけないエラーの中身を返さないこと、を確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

describe("表（migrations）", () => {
  it("16の記録の表（0001）と、5つのログインの表（0002）と、共通テストの記録の表（0003。G-6）・受験日（0005）・アイコン（0006。今は R2 に置くので使わない）・診断士の履歴（0007）の表がすべてできる", async () => {
    const { results } = await api.db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")
      .all<{ name: string }>();
    expect(results.map((r) => r.name)).toEqual(
      [
        "AifAnswerHistory",
        "AifAttempt",
        "AifSession",
        "AnswerHistory",
        "Attempt",
        "CertAnswerHistory",
        "CertAttempt",
        "CertSession",
        "ExamDate",
        "ExamSession",
        "KyotsuRecord",
        "Rating",
        "Report",
        "ShareCard",
        "SmeHistory",
        "SnsPostLog",
        "StudyDiary",
        "UserAvatar",
        "UserSettings",
        "UserStats",
        "account",
        "rateLimit",
        "session",
        "user",
        "verification",
      ].sort(),
    );
  });

  it("決まった値以外の status は、表が断る（CHECK）", async () => {
    const bad = api.db
      .prepare(
        "INSERT INTO AifSession (id, userId, setId, startedAt, answers, status, createdAt, updatedAt) VALUES ('s1','u','set','t','{}','done','t','t')",
      )
      .run();
    await expect(bad).rejects.toThrow();
  });

  it("壊れた JSON は、表が断る（CHECK json_valid）", async () => {
    const bad = api.db
      .prepare(
        "INSERT INTO AifSession (id, userId, setId, startedAt, answers, status, createdAt, updatedAt) VALUES ('s2','u','set','t','{壊れた','in_progress','t','t')",
      )
      .run();
    await expect(bad).rejects.toThrow();
  });

  it("学習日記は、1人1日1件まで（UNIQUE）", async () => {
    const ins = (id: string) =>
      api.db
        .prepare("INSERT INTO StudyDiary (id, userId, date, createdAt, updatedAt) VALUES (?, 'u1', '2026-12-02', 't', 't')")
        .bind(id)
        .run();
    await ins("u1#2026-12-02");
    await expect(ins("ちがうID")).rejects.toThrow();
  });
});

describe("入口の決まり", () => {
  it("GET /health は、ログインなしで ok を返す", async () => {
    const res = await api.app.request("/health", {}, api.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("知らない操作の名前は 404", async () => {
    const r = await api.call("noSuchOperation", {}, "user-a");
    expect(r.status).toBe(404);
  });

  it("ログインが必要な操作を、ゲストが呼ぶと 401", async () => {
    const r = await api.call<{ error: string }>("getMySettings");
    expect(r.status).toBe(401);
    expect(r.json.error).toBe("ログインが必要です");
  });

  it("本文が JSON でなければ 400", async () => {
    const r = await api.call<{ error: string }>("updateMySettings", "これは JSON ではない", "user-a");
    expect(r.status).toBe(400);
  });

  it("本文が配列なら 400（引数のまとまりでない）", async () => {
    const r = await api.call("updateMySettings", "[1,2]", "user-a");
    expect(r.status).toBe(400);
  });

  it("思いがけないエラーは 500 で、中身（SQL など）を返さない", async () => {
    // 表を消して、DB のエラーをわざと起こす（このテストのファイルの最後に置く）
    await api.db.prepare("DROP TABLE UserSettings").run();
    const r = await api.call<{ error: string }>("getMySettings", {}, "user-a");
    expect(r.status).toBe(500);
    expect(r.json.error).not.toMatch(/UserSettings|SQL|table/i);
  });
});
