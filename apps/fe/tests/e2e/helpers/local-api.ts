/*
  ================================================================
  E2E（Playwright）で使う、手元の API（cf dev）まわりの部品（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  以前の E2E は、AWS の sandbox の Cognito に利用者を作り、DynamoDB の記録を管理者の権限で消していました
  （tests/integration/test-users.ts）。これからは、手元で動かしている API の Worker
  （cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）と、その手元の D1（SQLite のデータベース）を使います。
  AWS の sandbox や Amplify の接続先の設定ファイルは要りません。

  ここにあるもの
    ensureTestUser       … テスト用の利用者を用意する（共通の部品 ensureLocalUser を呼ぶ）
    createDisposableUser … 退会のテスト用に、毎回ちがう利用者を作る
    clearUserRows        … その利用者の記録（解答の記録・連続日数・学習日記など）を、手元の D1 から消す
    userExists           … その利用者が、手元の D1 にまだいるか
    submitLogin・login   … ログイン画面から、その利用者でログインする（login はログインが終わるまで待つ）

  ■ 手元の D1 だけに触る（動いている cf dev の中で SQL を流す）
    SQL は、共通の部品 localSql（packages/ui/src/testing/local-user.ts）で、動いている cf dev に頼んで流します。
    手元の D1 だけが相手で、本番・dev の D1 には触りません。
    cf d1 raw --local は使いません。動いている cf dev と同じ SQLite のファイルを別のプロセスが開くことになり、
    テストを同時に流したときに、ファイルが壊れて API が動かなくなったため（2026-12-02）。
    値は SQL の文に埋め込まず、? と params で渡します（文字の書き換えの事故を防ぐため）。

  パスワードは、手元だけのテスト用の決まった値です（本物の利用者のものではない。local-user.ts の説明）。
*/

import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";
import { ensureLocalUser, localSql } from "@study-shiken/ui/testing/local-user";

export { localSql };

/** テスト用の利用者 */
export type TestUser = { email: string; password: string };

/**
 * テスト用の利用者を用意する（なければ手元の API に作り、メールアドレスを確かめた状態にする）。
 * メールアドレスは「fe-<label>@e2e.example.com」になります（ほかのアプリの E2E の利用者とぶつからないように fe- を付ける）。
 *
 * @param label 利用者の見分け（例："e2e-mypage"）
 * @param options.admin 管理者にするか（管理画面のテスト）
 * @returns メールアドレスとパスワード
 */
export async function ensureTestUser(label: string, options: { admin?: boolean } = {}): Promise<TestUser> {
  try {
    return await ensureLocalUser(`fe-${label}`, options);
  } catch {
    // 新規登録の入口の回数の制限（1分に5回）に当たったときなど。記録を消して、1回だけやり直す（resetRateLimit の説明）
    await resetRateLimit();
    return ensureLocalUser(`fe-${label}`, options);
  }
}

/**
 * 使い捨ての利用者を作る（退会のテスト用。毎回ちがうメールアドレスにする）。
 * 同じテストを2回続けて実行しても、前回の利用者（消し忘れたもの）とぶつからないように、乱数を入れます。
 *
 * @param label 何のテストで使うかの目印（例："delete"）
 * @returns メールアドレスとパスワード
 */
export async function createDisposableUser(label: string): Promise<TestUser> {
  return ensureTestUser(`disposable-${label}-${randomUUID().slice(0, 8)}`);
}

/** 利用者の記録を消してよい表（どれも userId の列を持つ。表の名前は、この決まった一覧からだけ SQL に入れる） */
export type UserTable = "AnswerHistory" | "Attempt" | "ExamSession" | "UserStats" | "UserSettings" | "StudyDiary" | "Rating";

/**
 * その利用者の記録を、指定した表から消す（毎回「まだ何もしていない」状態からテストを始めるため）。
 * だれの記録かは、メールアドレスから利用者の ID を引いて決めます。
 *
 * @param user テスト用の利用者
 * @param tables 消す表
 */
export async function clearUserRows(user: TestUser, tables: readonly UserTable[]): Promise<void> {
  for (const table of tables) {
    await localSql(`DELETE FROM ${table} WHERE userId = (SELECT id FROM "user" WHERE email = ?)`, [user.email]);
  }
}

/**
 * その利用者が、手元の D1 にまだいるか（退会したあと、本当に消えたかを確かめる）。
 *
 * @param user テスト用の利用者
 * @returns いれば true
 */
export async function userExists(user: TestUser): Promise<boolean> {
  const rows = await localSql('SELECT count(*) AS n FROM "user" WHERE email = ?', [user.email]);
  return Number(rows[0]?.n ?? 0) > 0;
}

/**
 * 使い捨ての利用者を、手元の D1 から消す（テストの後片付け。もう消えていれば何もしない）。
 * 記録の表は、退会のテストでは画面の操作で消えているはずなので、ここではログインのしくみの利用者だけを消します
 * （session・account は、表の決まり〈on delete cascade〉で一緒に消える）。
 *
 * @param user テスト用の利用者
 */
export async function deleteUser(user: TestUser): Promise<void> {
  await localSql('DELETE FROM "user" WHERE email = ?', [user.email]);
}

/**
 * API の「回数の制限」の記録を、手元の D1 から消す。
 *
 * API のログインのしくみは、同じ送り元からのログインを1分に10回まで、ほかの入口を1分に60回までに制限しています
 * （パスワードの総当たりを防ぐため。apps/api/src/auth/index.ts の rateLimit）。
 * 手元の E2E は、すべての通信が同じ送り元（自分のパソコン）から届くので、テストを続けて流すと制限に当たることがあります。
 * そこで、制限に当たったときだけ、手元の D1 の記録（rateLimit の表）を消します。手元だけの操作で、本番の制限は変わりません。
 */
export async function resetRateLimit(): Promise<void> {
  await localSql('DELETE FROM "rateLimit"');
}

/**
 * ログイン画面（共通の AuthScreen）を開き、メールアドレスとパスワードを入れて「ログイン」を押す。
 * ログインできたかは確かめません（ログインできないことを確かめるテストでも使うため）。
 *
 * パスワードの入力欄は「パスワード」とぴったり同じ名前のもの（exact: true）を探します
 * （「入力した文字を表示する」などの、名前に「パスワード」を含むほかの部品と区別するため）。
 * 「ログイン」はタブ（role="tab"）とボタン（role="button"）の両方にあるので、ボタンの役割で探します。
 *
 * @param page Playwright のページ
 * @param user テスト用の利用者
 * @param next ログインのあとの戻り先（例："/mypage"）
 */
export async function submitLogin(page: Page, user: TestUser, next: string): Promise<void> {
  await page.goto(`/fe/login?next=${next}`);
  await page.getByLabel("メールアドレス", { exact: true }).fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
}

/**
 * ログイン画面から、指定した利用者でログインし、ログインが終わるまで待つ。
 *
 * @param page Playwright のページ
 * @param user テスト用の利用者
 * @param next ログインのあとの戻り先（例："/mypage"）
 */
export async function login(page: Page, user: TestUser, next: string): Promise<void> {
  await submitLogin(page, user, next);
  /*
    ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
    ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）。
    回数の制限に当たって断られたとき（「続けて何回も試したため…」）だけ、記録を消して1回だけやり直す
  */
  const banner = page.getByRole("banner");
  const limited = page.getByRole("alert").filter({ hasText: "続けて何回も試したため" });
  await expect(banner.and(page.locator('[data-auth="authenticated"]')).or(limited)).toBeVisible();
  if (await limited.isVisible()) {
    await resetRateLimit();
    await submitLogin(page, user, next);
  }
  await expect(banner).toHaveAttribute("data-auth", "authenticated");
}
