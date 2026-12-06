/*
  ログインのしくみ（Better Auth）の結合テスト（CF-3）。
  本番と同じく、ログインの印（cookie）で呼んだ人を割り出す形（testUsers: false）で、
  登録 → 確認コード → ログイン → 操作 → ログアウト、パスワードの再設定、メールアドレスの変更、退会 を通して確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { SIGN_IN_PER_MINUTE } from "../src/auth";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi({ testUsers: false });
});
afterAll(async () => {
  await api.dispose();
});

const EMAIL = "taro@example.com";
const PASSWORD = "Abcdef1!";
let cookie = "";

describe("登録と確認コード", () => {
  it("パスワードの決まり（英大文字・英小文字・数字・記号）に合わなければ断る", async () => {
    const r = await api.auth<{ message: string }>("/sign-up/email", { email: EMAIL, password: "abcdefgh", name: "" });
    expect(r.status).toBe(400);
    expect(r.json.message).toMatch(/英大文字/);
  });

  it("登録すると、6けたの確認コードがメールで届く。確認の前はログインできない", async () => {
    const r = await api.auth("/sign-up/email", { email: EMAIL, password: PASSWORD, name: "" });
    expect(r.status).toBe(200);
    expect(api.lastOtp(EMAIL)).toMatch(/^\d{6}$/);
    const login = await api.auth("/sign-in/email", { email: EMAIL, password: PASSWORD });
    expect(login.status).toBe(403);
  });

  it("確認コードがちがえば断る", async () => {
    const r = await api.auth("/email-otp/verify-email", { email: EMAIL, otp: "000000" });
    expect(r.status).toBe(400);
  });

  it("正しい確認コードで確かめると、そのままログインした状態になる", async () => {
    const r = await api.auth<{ user: { id: string; role: string } }>("/email-otp/verify-email", {
      email: EMAIL,
      otp: api.lastOtp(EMAIL),
    });
    expect(r.status).toBe(200);
    expect(r.cookie).toMatch(/study-shiken\.session_token=/);
    expect(r.json.user.role).toBe("user");
    cookie = r.cookie;
  });

  it("確認コードは、ハッシュで保存される（コードそのものは表にない）", async () => {
    const code = api.lastOtp(EMAIL);
    const rows = await api.db.prepare("SELECT value FROM verification").all<{ value: string }>();
    for (const row of rows.results) expect(row.value).not.toContain(code);
  });
});

describe("ログインの印で操作を呼ぶ", () => {
  it("ログインの印があれば、本人の設定を読み書きできる", async () => {
    const r = await api.call("updateFontScale", { fontScale: 110 }, { cookie });
    expect(r).toEqual({ status: 200, json: { examDate: null, fontScale: 110 } });
  });

  it("印がなければ 401、偽の印でも 401", async () => {
    expect((await api.call("getMySettings")).status).toBe(401);
    expect((await api.call("getMySettings", {}, { cookie: "study-shiken.session_token=fake-token" })).status).toBe(401);
  });

  it("登録の本文に role: admin を入れても、管理者にはならない", async () => {
    await api.auth("/sign-up/email", { email: "evil@example.com", password: PASSWORD, name: "", role: "admin" });
    const row = await api.db.prepare(`SELECT role FROM "user" WHERE email = 'evil@example.com'`).first<{ role: string }>();
    expect(row?.role).toBe("user");
  });

  it("ほかのサイト（trustedOrigins にない）からのログインは断る", async () => {
    const res = await api.app.request(
      "/auth/sign-in/email",
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://evil.example.com", cookie },
        body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
      },
      api.env,
    );
    expect(res.status).toBe(403);
  });

  it("ログアウトすると、その印ではもう呼べない", async () => {
    const login = await api.auth("/sign-in/email", { email: EMAIL, password: PASSWORD });
    expect(login.status).toBe(200);
    const out = await api.auth("/sign-out", {}, login.cookie);
    expect(out.status).toBe(200);
    expect((await api.call("getMySettings", {}, { cookie: login.cookie })).status).toBe(401);
  });

  it("同じ送り元から短い時間にログインを何回も試すと、429 で断る（総当たりを防ぐ）", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < SIGN_IN_PER_MINUTE + 2; i++) {
      statuses.push((await api.auth("/sign-in/email", { email: EMAIL, password: "Wrong123!" }, undefined, "192.0.2.1")).status);
    }
    expect(statuses.slice(0, SIGN_IN_PER_MINUTE).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it("パスワードがちがえばログインできない", async () => {
    const r = await api.auth("/sign-in/email", { email: EMAIL, password: "Wrong123!" });
    expect(r.status).toBe(401);
  });
});

describe("パスワードの再設定・変更", () => {
  const NEW_PASSWORD = "Newpass9#";

  it("確認コードで再設定すると、新しいパスワードで入れて、前のログインの印は切れる", async () => {
    const before = await api.auth("/sign-in/email", { email: EMAIL, password: PASSWORD });
    await api.auth("/email-otp/request-password-reset", { email: EMAIL });
    const r = await api.auth("/email-otp/reset-password", {
      email: EMAIL,
      otp: api.lastOtp(EMAIL),
      password: NEW_PASSWORD,
    });
    expect(r.status).toBe(200);
    expect((await api.call("getMySettings", {}, { cookie: before.cookie })).status).toBe(401);
    expect((await api.auth("/sign-in/email", { email: EMAIL, password: PASSWORD })).status).toBe(401);
    const after = await api.auth("/sign-in/email", { email: EMAIL, password: NEW_PASSWORD });
    expect(after.status).toBe(200);
    cookie = after.cookie;
  });

  it("再設定でも、パスワードの決まりに合わなければ断る", async () => {
    await api.auth("/email-otp/request-password-reset", { email: EMAIL });
    const r = await api.auth("/email-otp/reset-password", { email: EMAIL, otp: api.lastOtp(EMAIL), password: "short" });
    expect(r.status).toBe(400);
  });

  it("ログイン中にパスワードを変えられる（今のパスワードが要る）", async () => {
    const bad = await api.auth("/change-password", { currentPassword: "Wrong123!", newPassword: "Another1$" }, cookie);
    expect(bad.status).toBe(400);
    const ok = await api.auth("/change-password", { currentPassword: NEW_PASSWORD, newPassword: "Another1$" }, cookie);
    expect(ok.status).toBe(200);
    expect((await api.auth("/sign-in/email", { email: EMAIL, password: "Another1$" })).status).toBe(200);
  });
});

describe("メールアドレスの変更", () => {
  it("新しいアドレスに届いた確認コードで、メールアドレスが変わる", async () => {
    const login = await api.auth("/sign-in/email", { email: EMAIL, password: "Another1$" });
    const req = await api.auth("/email-otp/request-email-change", { newEmail: "jiro@example.com" }, login.cookie);
    expect(req.status).toBe(200);
    const r = await api.auth(
      "/email-otp/change-email",
      { newEmail: "jiro@example.com", otp: api.lastOtp("jiro@example.com") },
      login.cookie,
    );
    expect(r.status).toBe(200);
    expect((await api.auth("/sign-in/email", { email: "jiro@example.com", password: "Another1$" })).status).toBe(200);
  });
});

describe("退会", () => {
  it("本人の記録とログインの記録が消え、誤り報告は本人と切り離して残る", async () => {
    const login = await api.auth<{ user: { id: string } }>("/sign-in/email", {
      email: "jiro@example.com",
      password: "Another1$",
    });
    const id = login.json.user.id;
    // ほかの人の記録も置いておき、消えないことを確かめる
    await api.db.batch([
      api.db.prepare(
        "INSERT INTO Report (id, userId, questionId, category, status, createdAt, updatedAt) VALUES ('r1', ?, 'alg-0001', 'typo', 'open', 't', 't')",
      ).bind(id),
      api.db.prepare(
        "INSERT INTO AifAnswerHistory (id, userId, questionId, mode, correct, answeredAt, createdAt, updatedAt) VALUES ('h1', ?, 'q', 'single', 1, 't', 't', 't')",
      ).bind(id),
      api.db.prepare(
        "INSERT INTO AifAnswerHistory (id, userId, questionId, mode, correct, answeredAt, createdAt, updatedAt) VALUES ('h2', 'other', 'q', 'single', 1, 't', 't', 't')",
      ),
      // 共通テストの記録をアカウントに保存したもの（G-6）。本人の分は消え、ほかの人の分は残る
      api.db.prepare(`INSERT INTO KyotsuRecord (userId, site, "key", payload, updatedAt) VALUES (?, 'joho1', 'joho1.guest-records.v1', '[]', 't')`).bind(id),
      api.db.prepare(`INSERT INTO KyotsuRecord (userId, site, "key", payload, updatedAt) VALUES (?, 'bio', 'study-shiken-bio-words-v1', '{}', 't')`).bind(id),
      api.db.prepare(`INSERT INTO KyotsuRecord (userId, site, "key", payload, updatedAt) VALUES ('other', 'joho1', 'joho1.guest-records.v1', '[]', 't')`),
    ]);

    const r = await api.call<{ deleted: boolean; deletedCounts: Record<string, number>; anonymizedReports: number }>(
      "deleteAccount",
      {},
      { cookie: login.cookie },
    );
    expect(r.status).toBe(200);
    expect(r.json.deletedCounts.AifAnswerHistory).toBe(1);
    expect(r.json.deletedCounts.KyotsuRecord).toBe(2);
    expect(r.json.anonymizedReports).toBe(1);

    const count = async (sql: string) => (await api.db.prepare(sql).bind(id).first<{ n: number }>())?.n;
    expect(await count(`SELECT count(*) AS n FROM "user" WHERE id = ?`)).toBe(0);
    expect(await count("SELECT count(*) AS n FROM session WHERE userId = ?")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM account WHERE userId = ?")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM UserSettings WHERE userId = ?")).toBe(0);
    expect((await api.db.prepare("SELECT userId FROM Report WHERE id = 'r1'").first())?.userId).toBe("deleted");
    expect(await api.db.prepare("SELECT id FROM AifAnswerHistory WHERE id = 'h2'").first()).not.toBeNull();
    expect(await count("SELECT count(*) AS n FROM KyotsuRecord WHERE userId = ?")).toBe(0);
    expect(await api.db.prepare("SELECT userId FROM KyotsuRecord WHERE userId = 'other'").first()).not.toBeNull();
    // もうその印では呼べず、そのパスワードでも入れない
    expect((await api.call("getMySettings", {}, { cookie: login.cookie })).status).toBe(401);
    expect((await api.auth("/sign-in/email", { email: "jiro@example.com", password: "Another1$" })).status).toBe(401);
  });

  it("退会で消す表の一覧に、userId を持つ記録の表がすべて入っている", async () => {
    const { USER_TABLES } = await import("../src/routes/account");
    const { results } = await api.db
      .prepare(
        "SELECT m.name AS name FROM sqlite_master m, pragma_table_info(m.name) p WHERE m.type = 'table' AND p.name = 'userId' AND m.name NOT IN ('session', 'account', 'Report')",
      )
      .all<{ name: string }>();
    expect([...USER_TABLES].sort()).toEqual(results.map((r) => r.name).sort());
  });
});
