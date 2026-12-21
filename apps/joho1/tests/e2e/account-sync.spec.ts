/*
  「アカウントに保存（任意）」（G-6。docs/spec/17-growth.md 4-5）の画面の通し確認（情報Ⅰ）。
    1. ゲスト：記録のページに、小さな案内と、入口のログインへのリンク（戻り先つき）だけが出る。保存・読み込みのボタンは出ない
    2. ログイン：アカウントに保存 → 端末の記録を消す → アカウントから読み込む（合わせる）→ 元に戻る
  2 は、手元の API（cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）が動いているときだけ流します
  （このアプリの E2E は、ふだんは API なしで流せるようにしているため。動いていなければ飛ばす）。
  テスト用の利用者は、手元の D1 にだけ作ります（packages/ui/src/testing/local-user.ts）。本番・dev の環境には流しません。
*/
import { expect, test, type Page } from "@playwright/test";

import { ensureLocalUser, LOCAL_API_ORIGIN, localSql } from "@study-shiken/ui/testing/local-user";

/** このサイトの3つのキー（src/lib/backup-spec.ts） */
const KEYS = { records: "joho1.guest-records.v1", words: "joho1.word-progress.v1", single: "joho1.single-record.v1" } as const;

/** テスト用の記録（tests/e2e/backup.spec.ts と同じ形） */
const SEED = {
  [KEYS.records]: [{ setId: "j1-mock-01", title: "アカウントの回A", earned: 62, points: 100, sections: [{ title: "第1問", earned: 12, points: 20 }], at: "2026-12-02T03:00:00.000Z" }],
  [KEYS.words]: { bit: { level: 2, due: "2026-12-08", seen: 3, lapses: 1, last: "2026-12-05" } },
  [KEYS.single]: [
    { id: "j1-0001", correct: true, at: "2026-12-01T01:00:00.000Z" },
    { id: "j1-0002", correct: false, at: "2026-12-02T02:00:00.000Z" },
  ],
};

/** localStorage の3つのキーの中身を読む（比べるため） */
const readAll = (page: Page) =>
  page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, JSON.parse(window.localStorage.getItem(k) ?? "null")])), Object.values(KEYS));

/** 手元の API が動いているか */
async function apiIsUp(): Promise<boolean> {
  try {
    return (await fetch(`${LOCAL_API_ORIGIN}/health`)).ok;
  } catch {
    return false;
  }
}

test("ゲストには、案内と入口のログインへのリンクだけが出る（戻り先はこのページの #account）", async ({ page, baseURL }) => {
  await page.goto("/joho1/record");
  const panel = page.getByTestId("account-sync");
  await expect(panel).toContainText("アカウントに保存（任意）");
  await expect(panel).toContainText("登録しなくても、今までどおり使えます");
  const href = await page.getByTestId("account-sync-login").getAttribute("href");
  const url = new URL(href!);
  expect(url.pathname).toBe("/login");
  // 戻り先には住所の頭（/joho1）も入る（2026-12-21。入口のログインは「オリジン＋住所の頭」で戻ってよいかを確かめる）
  expect(url.searchParams.get("next")).toBe(`${new URL(baseURL!).origin}/joho1/record#account`);
  await expect(page.getByTestId("account-sync-save")).toHaveCount(0);
  await expect(page.getByTestId("account-sync-load")).toHaveCount(0);
  // ファイルの書き出し・読み込み（G-1）は、今までどおり使える
  await expect(page.getByTestId("backup-export")).toBeVisible();
});

test("ログインして、保存 → 端末の記録を消す → 読み込む で元に戻る", async ({ page, baseURL }) => {
  test.skip(!(await apiIsUp()), "手元の API（apps/api の npm run dev）が動いていないので飛ばす");
  const origin = new URL(baseURL!).origin;
  const user = await ensureLocalUser("joho1-account-e2e", { origin });
  // 前に流したときにアカウントに残った記録を消す（手元の D1 だけ）
  await localSql(`DELETE FROM KyotsuRecord WHERE userId = (SELECT id FROM "user" WHERE email = ?)`, [user.email]);

  // ログイン（このサイトの /api/auth を通す。page.request の cookie はブラウザと共有される）
  const res = await page.request.post("/joho1/api/auth/sign-in/email", {
    data: { email: user.email, password: user.password, rememberMe: true },
    headers: { origin },
  });
  expect(res.ok()).toBe(true);

  await page.goto("/joho1/record");
  await page.evaluate((seed) => {
    for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, JSON.stringify(v));
  }, SEED);
  await page.reload();
  const before = await readAll(page);

  // ログインしているときは、保存・読み込みのボタンが出る（まだ保存していない）
  await expect(page.getByTestId("account-sync-saved-at")).toHaveText("最後に保存した日時：まだ保存していません");

  // 1. アカウントに保存
  await page.getByTestId("account-sync-save").click();
  await expect(page.getByTestId("account-sync-message-success")).toContainText("回の記録 1件・用語 1語・1問ずつ 2問");
  await expect(page.getByTestId("account-sync-saved-at")).not.toContainText("まだ保存していません");

  // 2. 端末の記録を消す
  await page.evaluate((keys) => keys.forEach((k) => window.localStorage.removeItem(k)), Object.values(KEYS));
  await page.reload();
  await expect(page.getByTestId("guest-records")).not.toContainText("アカウントの回A");

  // 3. アカウントから読み込む（中身の数を見てから、合わせて入れる）
  await page.getByTestId("account-sync-load").click();
  await expect(page.getByTestId("account-sync-counts")).toContainText("回の記録：1件");
  await expect(page.getByRole("radio", { name: /合わせる/ }).last()).toBeChecked();
  await page.getByTestId("account-sync-apply").click();
  await expect(page.getByTestId("account-sync-message-success")).toContainText("この端末に記録を入れました");
  await expect(page.getByTestId("guest-records")).toContainText("アカウントの回A");
  expect(await readAll(page)).toEqual(before);
});
