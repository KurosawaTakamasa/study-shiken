/*
  本人の設定（getMySettings・updateMySettings・updateFontScale）の結合テスト（CF-2）。
  今の tests/integration（AWS の sandbox に対して流していたもの）の設定の確かめを、D1 に対して流します。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jstDate } from "../../fe/shared/date";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 今日から days 日あとの日付（受験日に使う。過去の日付は断られるため） */
function daysLater(days: number): string {
  return jstDate(new Date(Date.now() + days * 86_400_000));
}

describe("本人の設定", () => {
  it("まだ保存していなければ、両方 null", async () => {
    const r = await api.call("getMySettings", {}, "user-a");
    expect(r).toEqual({ status: 200, json: { examDate: null, fontScale: null } });
  });

  it("受験日だけを送ると、受験日だけが保存される（文字の大きさは null のまま）", async () => {
    const date = daysLater(30);
    const r = await api.call("updateMySettings", { examDate: date }, "user-a");
    expect(r).toEqual({ status: 200, json: { examDate: date, fontScale: null } });
  });

  it("文字の大きさだけを送ると、受験日はそのまま残る（送らなかった項目は変えない）", async () => {
    const r = await api.call<{ examDate: string; fontScale: number }>("updateFontScale", { fontScale: 120 }, "user-a");
    expect(r.status).toBe(200);
    expect(r.json.fontScale).toBe(120);
    expect(r.json.examDate).toBe(daysLater(30));
  });

  it("null を送った項目は消える", async () => {
    const r = await api.call<{ examDate: string | null; fontScale: number }>("updateMySettings", { examDate: null }, "user-a");
    expect(r.json).toEqual({ examDate: null, fontScale: 120 });
  });

  it("範囲の外の値は 400 で断り、何も保存しない（片方だけ保存されることもない）", async () => {
    const r = await api.call<{ error: string }>(
      "updateMySettings",
      { examDate: daysLater(10), fontScale: 9999 },
      "user-a",
    );
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/文字の大きさ/);
    const now = await api.call("getMySettings", {}, "user-a");
    expect(now.json).toEqual({ examDate: null, fontScale: 120 });
  });

  it("過去の受験日は 400", async () => {
    const r = await api.call("updateMySettings", { examDate: "2020-01-01" }, "user-a");
    expect(r.status).toBe(400);
  });

  it("本文に userId を入れても無視され、他人の設定は書き換わらない", async () => {
    await api.call("updateFontScale", { fontScale: 90, userId: "user-a", id: "user-a" }, "user-b");
    const a = await api.call("getMySettings", {}, "user-a");
    const b = await api.call("getMySettings", {}, "user-b");
    expect(a.json).toEqual({ examDate: null, fontScale: 120 });
    expect(b.json).toEqual({ examDate: null, fontScale: 90 });
  });

  it("表の行の id・userId は、ログインの印の ID になる", async () => {
    const row = await api.db.prepare("SELECT id, userId FROM UserSettings WHERE id = 'user-b'").first();
    expect(row).toEqual({ id: "user-b", userId: "user-b" });
  });
});
