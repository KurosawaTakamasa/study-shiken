/*
  ================================================================
  E2E のテスト用の利用者まわりの決まりごと（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  利用者を作る処理そのものは、共通の部品 ensureLocalUser（packages/ui/src/testing/local-user.ts）です。
  共通の部品は、動いている cf dev（手元の API）の中で SQL を流して、メールアドレスを確かめた状態にします
  （以前の cf d1 raw --local は、別のプロセスが同じ SQLite のファイルを開くため、同時にたくさん呼ぶとファイルが壊れた。2026-12-02）。

  このファイルには、global-setup.ts と user.spec.ts が共有する値（利用者の見分け・ログインの印のファイル・環境変数の名前）を置きます。
  ここで扱うパスワードは、手元だけのテスト用の決まった値です（本物の利用者のものではない）。
*/

import path from "node:path";

import type { LocalTestUser } from "@study-shiken/ui/testing/local-user";

export { ensureLocalUser, type LocalTestUser } from "@study-shiken/ui/testing/local-user";

/** E2E で使う利用者の見分け（メールアドレスは saa-e2e@e2e.example.com になる） */
export const E2E_USER_LABEL = "saa-e2e";

/*
  globalSetup（global-setup.ts）でログインしたときの、ログインの印（cookie）を書いておくファイル。
  user.spec.ts は test.use({ storageState }) でこれを読み、テストのたびに画面からログインし直さずに済ませる。
  test-results/ の中に置くのは、Git に入れない場所（.gitignore）で、テストのたびに作り直される場所だから
*/
export const AUTH_STATE_FILE = path.join(__dirname, "..", "..", "test-results", ".auth", `${E2E_USER_LABEL}.json`);

/** globalSetup が、テストのプロセスへ利用者を渡すときの環境変数の名前（globalSetup で決めた環境変数は、テストのプロセスに引き継がれる） */
export const USER_ENV = { email: "SAA_E2E_EMAIL", password: "SAA_E2E_PASSWORD" } as const;

/**
 * globalSetup が用意した利用者を読む（user.spec.ts から使う）。
 *
 * @returns メールアドレスとパスワード
 * @throws Error globalSetup が動いていないとき
 */
export function e2eUser(): LocalTestUser {
  const email = process.env[USER_ENV.email];
  const password = process.env[USER_ENV.password];
  if (!email || !password) throw new Error("テスト用の利用者がありません（tests/e2e/global-setup.ts が動いていません）");
  return { email, password };
}
