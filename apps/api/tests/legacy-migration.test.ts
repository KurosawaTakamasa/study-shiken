/*
  今の Cognito の利用者を、初めてログインしたときに移す処理（src/auth/legacy-migration.ts）の結合テスト（CF-3）。
  Cognito の代わりに、「このメールアドレスとパスワードなら、この sub」と答えるにせの確かめ方を使います。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { LegacyUser } from "../src/lib/cognito-srp";
import { setupApi } from "./helpers";

/** にせの Cognito にいる利用者（メールアドレス → パスワードと、確かめられたときに返す中身） */
const COGNITO: Record<string, { password: string; user: LegacyUser }> = {
  "hanako@example.com": {
    password: "Hanako1!",
    user: { sub: "11111111-aaaa-bbbb-cccc-000000000001", email: "hanako@example.com", isAdmin: false },
  },
  "admin@example.com": {
    password: "Admin12#",
    user: { sub: "11111111-aaaa-bbbb-cccc-000000000002", email: "admin@example.com", isAdmin: true },
  },
  "imported@example.com": {
    password: "Import1!",
    user: { sub: "11111111-aaaa-bbbb-cccc-000000000003", email: "imported@example.com", isAdmin: false },
  },
  "mismatch@example.com": {
    password: "Mismat1!",
    user: { sub: "11111111-aaaa-bbbb-cccc-000000000004", email: "mismatch@example.com", isAdmin: false },
  },
};
let cognitoCalls = 0;

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi({
    testUsers: false,
    legacy: async (email, password) => {
      cognitoCalls++;
      const found = COGNITO[email];
      return found && found.password === password ? found.user : null;
    },
  });
  // 切り替え（CF-9）で、Cognito の一覧から「パスワードなし」で入れておく利用者の見本
  const now = new Date().toISOString();
  await api.db.batch([
    api.db
      .prepare(`INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, role) VALUES (?, '', ?, 1, ?, ?, 'user')`)
      .bind(COGNITO["imported@example.com"].user.sub, "imported@example.com", now, now),
    // 表の ID が Cognito の sub と食い違う、ありえないはずの利用者
    api.db
      .prepare(`INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, role) VALUES ('ちがうID', '', ?, 1, ?, ?, 'user')`)
      .bind("mismatch@example.com", now, now),
  ]);
  // 前の記録（sub で結びついている）
  await api.db
    .prepare("INSERT INTO UserSettings (id, userId, fontScale, createdAt, updatedAt) VALUES (?, ?, 130, 't', 't')")
    .bind(COGNITO["hanako@example.com"].user.sub, COGNITO["hanako@example.com"].user.sub)
    .run();
});
afterAll(async () => {
  await api.dispose();
});

describe("初めてのログインで、今の Cognito から移す", () => {
  it("Cognito のパスワードで入れて、ID は Cognito の sub。前の記録がそのまま本人のものになる", async () => {
    const r = await api.auth<{ user: { id: string } }>("/sign-in/email", { email: "hanako@example.com", password: "Hanako1!" });
    expect(r.status).toBe(200);
    expect(r.json.user.id).toBe(COGNITO["hanako@example.com"].user.sub);
    const settings = await api.call("getMySettings", {}, { cookie: r.cookie });
    expect(settings.json).toEqual({ examDate: null, fontScale: 130 });
  });

  it("パスワードはハッシュで保存され、元のパスワードは表にない", async () => {
    const row = await api.db
      .prepare("SELECT password FROM account WHERE userId = ?")
      .bind(COGNITO["hanako@example.com"].user.sub)
      .first<{ password: string }>();
    expect(row?.password).toBeTruthy();
    expect(row?.password).not.toContain("Hanako1!");
  });

  it("2回目からは Cognito に問い合わせない", async () => {
    const before = cognitoCalls;
    const r = await api.auth("/sign-in/email", { email: "hanako@example.com", password: "Hanako1!" });
    expect(r.status).toBe(200);
    expect(cognitoCalls).toBe(before);
  });

  it("Cognito の admin のグループの人は、管理者として移る", async () => {
    const r = await api.auth<{ user: { role: string } }>("/sign-in/email", { email: "admin@example.com", password: "Admin12#" });
    expect(r.status).toBe(200);
    expect(r.json.user.role).toBe("admin");
  });

  it("先に入れておいた（パスワードなしの）利用者にも、パスワードの記録が足される", async () => {
    const r = await api.auth<{ user: { id: string } }>("/sign-in/email", { email: "imported@example.com", password: "Import1!" });
    expect(r.status).toBe(200);
    expect(r.json.user.id).toBe(COGNITO["imported@example.com"].user.sub);
  });

  it("Cognito でパスワードがちがえば、移さず、ログインもできない", async () => {
    const r = await api.auth("/sign-in/email", { email: "nobody@example.com", password: "Nobody1!" });
    expect(r.status).toBe(401);
    const row = await api.db.prepare(`SELECT id FROM "user" WHERE email = 'nobody@example.com'`).first();
    expect(row).toBeNull();
  });

  it("表の ID と Cognito の sub が食い違うときは、移さない（別の人の記録に入らないように）", async () => {
    const r = await api.auth("/sign-in/email", { email: "mismatch@example.com", password: "Mismat1!" });
    expect(r.status).toBe(401);
    const n = await api.db.prepare("SELECT count(*) AS n FROM account WHERE userId = 'ちがうID'").first<{ n: number }>();
    expect(n?.n).toBe(0);
  });

  it("移ったあとに新しいパスワードを決めても、Cognito の古いパスワードでは入れない", async () => {
    await api.auth("/email-otp/request-password-reset", { email: "imported@example.com" });
    const reset = await api.auth("/email-otp/reset-password", {
      email: "imported@example.com",
      otp: api.lastOtp("imported@example.com"),
      password: "Changed1!",
    });
    expect(reset.status).toBe(200);
    expect((await api.auth("/sign-in/email", { email: "imported@example.com", password: "Import1!" })).status).toBe(401);
    expect((await api.auth("/sign-in/email", { email: "imported@example.com", password: "Changed1!" })).status).toBe(200);
  });
});

describe("パスワードを忘れた、まだ移っていない人", () => {
  it("確認コードでパスワードを決めれば、パスワードの記録が作られて入れる（Cognito を使わない）", async () => {
    const sub = "22222222-aaaa-bbbb-cccc-000000000009";
    const now = new Date().toISOString();
    await api.db
      .prepare(`INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, role) VALUES (?, '', 'forgot@example.com', 1, ?, ?, 'user')`)
      .bind(sub, now, now)
      .run();
    await api.auth("/email-otp/request-password-reset", { email: "forgot@example.com" });
    const reset = await api.auth("/email-otp/reset-password", {
      email: "forgot@example.com",
      otp: api.lastOtp("forgot@example.com"),
      password: "Forgot1!",
    });
    expect(reset.status).toBe(200);
    const r = await api.auth<{ user: { id: string } }>("/sign-in/email", { email: "forgot@example.com", password: "Forgot1!" });
    expect(r.status).toBe(200);
    expect(r.json.user.id).toBe(sub);
  });
});

describe("先に入れておいた利用者のまちがい・Cognito の失敗", () => {
  it("先に入れておいた（パスワードなしの）利用者が、違うパスワードでログインすると 401", async () => {
    const r = await api.auth("/sign-in/email", { email: "imported@example.com", password: "Wrong-Passw0rd!" });
    expect(r.status).toBe(401);
  });

  it("Cognito への確かめが失敗しても 500 にせず、「違います」（401）を返す", async () => {
    const broken = await setupApi({
      testUsers: false,
      legacy: async () => {
        throw new Error("通信に失敗しました");
      },
    });
    try {
      const r = await broken.auth("/sign-in/email", { email: "someone@example.com", password: "Some-Passw0rd!" });
      expect(r.status).toBe(401);
    } finally {
      await broken.dispose();
    }
  });
});
