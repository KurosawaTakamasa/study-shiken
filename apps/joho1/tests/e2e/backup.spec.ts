/*
  記録の引っ越し・バックアップ（G-1。docs/spec/17-growth.md）の画面の通し確認（情報Ⅰ）。
    1. 記録を作る → ファイルに保存する（ダウンロードを待つ）→ 記録を消す → ファイルから入れる → 元に戻る（ページを開き直さなくても一覧が新しくなる）
    2. 同じファイルを「合わせる」でもう一度入れても、記録が重ならない（増えない）
    3. 壊れたファイル・ほかのサイトのファイルは入らず、知らせが出る（記録は変わらない）
  記録は、このテストのブラウザの localStorage にだけあります（テストごとに新しいブラウザなので、前のテストの記録は残らない）。
  記録を作るところは、解く操作を毎回くり返すと長くなるので、localStorage に直接入れます（形は src/lib の各ファイルのとおり）。
  本番の環境には流しません（E2E_BASE_URL を本番にしない）。
*/
import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

/** このサイトの3つのキー（src/lib/backup.ts） */
const KEYS = { records: "joho1.guest-records.v1", words: "joho1.word-progress.v1", single: "joho1.single-record.v1" } as const;

/** テスト用の記録（回の記録 2件・用語 2語・1問ずつ 2問〈3回〉） */
const SEED = {
  [KEYS.records]: [{ setId: "j1-mock-01", title: "テストの回A", earned: 62, points: 100, sections: [{ title: "第1問", earned: 12, points: 20 }], at: "2026-12-02T03:00:00.000Z" }, { setId: "j1-mock-02", title: "テストの回B", earned: 48, points: 100, sections: [], at: "2026-12-01T03:00:00.000Z" }],
  [KEYS.words]: { bit: { level: 2, due: "2026-12-08", seen: 3, lapses: 1, last: "2026-12-05" }, byte: { level: 1, due: "2026-12-07", seen: 1, lapses: 0, last: "2026-12-06" } },
  [KEYS.single]: [
    { id: "j1-0001", correct: true, at: "2026-12-01T01:00:00.000Z" },
    { id: "j1-0001", correct: false, at: "2026-12-02T01:00:00.000Z" },
    { id: "j1-0002", correct: true, at: "2026-12-02T02:00:00.000Z" },
  ],
};

/** localStorage の3つのキーの中身を読む（比べるため） */
const readAll = (page: Page) =>
  page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, JSON.parse(window.localStorage.getItem(k) ?? "null")])), Object.values(KEYS));

test.describe("記録の引っ越し・バックアップ", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/joho1/record");
    await page.evaluate((seed) => {
      for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, JSON.stringify(v));
      window.localStorage.setItem("ss-theme", "dark"); // 表示の設定（ファイルに入らないことを確かめる）
    }, SEED);
    await page.reload();
    await expect(page.getByTestId("guest-records")).toContainText("テストの回A");
  });

  test("保存 → 消す → 入れる で元に戻り、同じファイルを合わせても重ならない", async ({ page }) => {
    const before = await readAll(page);

    // 1. ファイルに保存する（ダウンロードを待つ）
    const downloading = page.waitForEvent("download");
    await page.getByTestId("backup-export").click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^study-shiken-joho1-記録-\d{4}-\d{2}-\d{2}\.json$/);
    const file = await download.path();
    const json = JSON.parse(await readFile(file, "utf8"));
    expect(json).toMatchObject({ format: "study-shiken-backup", version: 1, site: "joho1" });
    expect(Object.keys(json.data).sort()).toEqual(Object.values(KEYS).sort());
    await expect(page.getByTestId("backup-message-success")).toContainText("ファイル");

    // 2. 記録を消す
    await page.evaluate((keys) => keys.forEach((k) => window.localStorage.removeItem(k)), Object.values(KEYS));
    await page.reload();
    await expect(page.getByTestId("guest-records")).not.toContainText("テストの回A");

    // 3. ファイルから入れる（中身の数を見てから、合わせて入れる）
    await page.getByTestId("backup-file").setInputFiles(file);
    await expect(page.getByTestId("backup-counts")).toContainText("回の記録：2件");
    await expect(page.getByTestId("backup-counts")).toContainText("用語：2語");
    await expect(page.getByTestId("backup-counts")).toContainText("1問ずつ：2問");
    await expect(page.getByRole("radio", { name: /合わせる/ })).toBeChecked();
    await page.getByTestId("backup-apply").click();
    await expect(page.getByTestId("backup-message-success")).toContainText("記録を入れました");
    // ページを開き直さなくても、一覧が新しくなる
    await expect(page.getByTestId("guest-records")).toContainText("テストの回A");
    expect(await readAll(page)).toEqual(before);
    // 表示の設定は、ファイルから書きかえられていない
    expect(await page.evaluate(() => window.localStorage.getItem("ss-theme"))).toBe("dark");

    // 4. 同じファイルを、もう一度「合わせる」で入れても増えない
    await page.getByTestId("backup-file").setInputFiles(file);
    await page.getByTestId("backup-apply").click();
    await expect(page.getByTestId("backup-message-success")).toContainText("回の記録 2件・用語 2語・1問ずつ 2問");
    expect(await readAll(page)).toEqual(before);
  });

  test("置きかえる：今の記録を消して、ファイルの記録だけにする", async ({ page }) => {
    const text = JSON.stringify({ format: "study-shiken-backup", version: 1, site: "joho1", exportedAt: "2026-12-06T12:00:00+09:00", data: { [KEYS.records]: [SEED[KEYS.records][1]] } });
    await page.getByTestId("backup-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByTestId("backup-counts")).toContainText("回の記録：1件");
    await page.getByRole("radio", { name: /置きかえる/ }).check();
    await page.getByTestId("backup-apply").click();
    await expect(page.getByTestId("backup-message-success")).toContainText("回の記録 1件");
    await expect(page.getByTestId("guest-records")).not.toContainText("テストの回A");
    // ファイルになかった用語の記録は、そのまま
    expect((await readAll(page))[KEYS.words]).toEqual(SEED[KEYS.words]);
  });

  test("壊れたファイル・ほかのサイトのファイルは入らず、知らせが出る", async ({ page }) => {
    const before = await readAll(page);
    const input = page.getByTestId("backup-file");

    await input.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from("{ これは壊れた JSON") });
    await expect(page.getByTestId("backup-message-error")).toContainText("読み込めませんでした");
    await expect(page.getByTestId("backup-confirm")).toHaveCount(0);

    const other = JSON.stringify({ format: "study-shiken-backup", version: 1, site: "bio", exportedAt: "2026-12-06T12:00:00+09:00", data: { [KEYS.records]: SEED[KEYS.records] } });
    await input.setInputFiles({ name: "other.json", mimeType: "application/json", buffer: Buffer.from(other) });
    await expect(page.getByTestId("backup-message-error")).toContainText("ほかのサイトの記録のファイル");
    await expect(page.getByTestId("backup-confirm")).toHaveCount(0);

    expect(await readAll(page)).toEqual(before);
  });

  test("ホームの「あなたの欄」から、欄へたどれる", async ({ page }) => {
    await page.goto("/joho1");
    await page.getByTestId("home-backup-link").click();
    await expect(page).toHaveURL(/\/record#backup$/);
    await expect(page.getByRole("heading", { name: "記録の引っ越し・バックアップ" })).toBeVisible();
  });
});
