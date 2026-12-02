/*
  ================================================================
  E2E（Playwright）のテスト用の利用者を、手元の API（cf dev）に作る（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  以前は、AWS の sandbox の Cognito に、管理者の操作で利用者を作っていました（apps/fe/tests/integration/test-users.ts）。
  これからは、手元で動かしている API の Worker（cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）に作ります。

  ■ 作り方
    1. API の新規登録の入口（/auth/sign-up/email）で登録する（もう登録してあれば、そのまま使う）
    2. メールの確認コードは、手元ではメールを送らずにログに出すだけなので、テストからは読めない。
       そこで、手元の D1（cf dev が使う .cloudflare/state の中の SQLite）を cf d1 raw --local で直接書き換え、
       「メールアドレスを確かめた」ことにする。管理者にするときは role も書き換える
    これは「手元の D1」だけに対する操作です（--local）。本番・dev の D1 には触りません。

  パスワードは、テストのたびに同じ決まった値です（手元だけの、テスト用の値。本物の利用者のものではない）。
*/

import { execFileSync } from "node:child_process";
import path from "node:path";

/** API の手元の URL（cf dev） */
export const LOCAL_API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:8787";

/** 手元の D1 の仮の ID（apps/api/cloudflare.config.ts の LOCAL_D1_ID と同じ） */
const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000001";

/** apps/api の場所（このファイルから数える） */
const API_DIR = path.join(import.meta.dirname, "..", "..", "..", "..", "apps", "api");

/** テスト用の利用者 */
export type LocalTestUser = { email: string; password: string };

/** テスト用のパスワード（手元だけ。パスワードの決まり＝8文字以上・英大文字・英小文字・数字・記号 を満たす） */
const TEST_PASSWORD = "E2e-Test-Passw0rd!";

/**
 * 手元の D1 に SQL を1つ流す（cf d1 raw --local）。
 *
 * @param sql SQL（値は ? で書き、params で渡す）
 * @param params ? に入れる値
 */
function localSql(sql: string, params: string[]): void {
  execFileSync("npx", ["cf", "d1", "raw", LOCAL_D1_ID, "--local", "--sql", sql, "--params", ...params, "--quiet"], {
    cwd: API_DIR,
    stdio: "pipe",
  });
}

/**
 * テスト用の利用者を用意する（なければ作り、メールアドレスを確かめた状態にする）。
 *
 * @param label 利用者の見分け（例："e2e"。メールアドレスに入る）
 * @param options.admin 管理者にするか
 * @param options.origin 登録の要求を送ったことにする画面のサイト（API の TRUSTED_ORIGINS にあるもの）
 * @returns メールアドレスとパスワード
 */
export async function ensureLocalUser(
  label: string,
  options: { admin?: boolean; origin?: string } = {},
): Promise<LocalTestUser> {
  const email = `${label}@e2e.example.com`;
  const res = await fetch(`${LOCAL_API_ORIGIN}/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: options.origin ?? "http://localhost:3000" },
    body: JSON.stringify({ email, password: TEST_PASSWORD, name: "" }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    // もう登録してある（前のテストで作った）なら、そのまま使う
    if (!String(body.code ?? "").startsWith("USER_ALREADY_EXISTS")) {
      throw new Error(`テスト用の利用者を作れませんでした（状態番号 ${res.status}。apps/api で npm run dev を動かしていますか）`);
    }
  }
  localSql('UPDATE "user" SET emailVerified = 1, role = ? WHERE email = ?', [options.admin ? "admin" : "user", email]);
  return { email, password: TEST_PASSWORD };
}
