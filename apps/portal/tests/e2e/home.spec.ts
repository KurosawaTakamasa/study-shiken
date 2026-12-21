/*
  ================================================================
  トップの「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくないので、ログインしていれば いま取り組んでいる試験、
  ログアウトであればログインや登録を促す」。src/components/home/PortalHomePanel.tsx）
  ================================================================
    1. ログインしていないとき：ヒーローの下に、登録とログインをすすめる欄が出る。
       「無料で登録」は新規登録のタブで開き、「先に問題を解いてみる」は試験を選ぶ場所（#home-goal）へ移る
    2. ログインしているとき：「おかえりなさい」と連続学習日数、いま取り組んでいる試験のカード（最近解いた順）が出る。
       getPortalOverview の結果を、サンプルのデータに差しかえて確かめる（user.spec.ts と同じやり方）
    3. どの試験も解いていなければ、「まずは試験を選ぶ」の案内が出る

  使うもの：手元の API（playwright.config.ts が動かす）と、テスト用の利用者「portal-e2e」（./local-user.ts）。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test, type Page } from "./fixtures";

import type { PortalOverview } from "../../../fe/shared/portal-overview";

import { RATE_LIMIT_WAIT_MS, ensureLocalUser, type LocalTestUser } from "./local-user";

/** 2つの試験を勉強している人のサンプル（AWS AI のほうが最近解いている） */
const SAMPLE: PortalOverview = {
  streak: { current: 4, longest: 9, studiedToday: false },
  exams: [
    {
      exam: "fe",
      answeredCount: 85,
      attemptCount: 6,
      lastStudiedAt: "2026-11-28T12:00:00.000Z",
      recentRate: 58,
      pass: { unit: "点", value: 550, target: 600 },
      weak: null,
      next: [{ label: "模擬試験 第3回を解く", href: "https://study-shiken.com/fe/mock/3" }],
    },
    {
      exam: "aif",
      answeredCount: 140,
      attemptCount: 3,
      lastStudiedAt: "2026-11-29T01:00:00.000Z",
      recentRate: 74,
      pass: { unit: "%", value: 75, target: 70 },
      weak: null,
      next: [{ label: "分野3の練習を解く", href: "https://study-shiken.com/aif/sets/aif-p3-01" }],
    },
  ],
};

/**
 * getPortalOverview の結果を、渡したデータに差しかえる（画面が呼ぶ /api/v1/getPortalOverview だけを横取りする）。
 *
 * @param page 画面
 * @param overview 返すデータ
 */
async function fakeOverview(page: Page, overview: PortalOverview) {
  await page.route("**/api/v1/getPortalOverview", (route) => route.fulfill({ json: overview }));
}

test.describe("ログインしていないとき", () => {
  test("登録とログインをすすめる欄が出て、「無料で登録」は新規登録のタブで開く", async ({ page }) => {
    await page.goto("/");
    const guest = page.getByTestId("home-guest");
    await expect(guest).toBeVisible();
    await expect(guest.getByRole("heading", { name: "無料で登録すると、もっと続けやすく" })).toBeVisible();
    await expect(guest.getByTestId("home-guest-login")).toHaveAttribute("href", "/login");
    await expect(guest.getByTestId("home-guest-start")).toHaveAttribute("href", "#home-goal");
    // 骨組みは、状態が分かったら消える
    await expect(page.getByTestId("home-skeleton")).toHaveCount(0);

    await guest.getByTestId("home-guest-register").click();
    await expect(page).toHaveURL(/\/login\?tab=signup$/);
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute("aria-selected", "true");
  });

  test("「先に問題を解いてみる」で、試験を選ぶ場所へ移る", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("home-guest-start").click();
    await expect(page).toHaveURL(/#home-goal$/);
    // 2026-12-13：移動先 #home-goal は「試験を選ぶ」の見出し（前は「目的から選ぶ」）
    await expect(page.getByRole("heading", { level: 2, name: "試験を選ぶ" })).toBeInViewport();
  });
});

test.describe("ログインしているとき", () => {
  let user: LocalTestUser;
  test.beforeAll(async () => {
    // 回数の制限にかかったときに、待ってやり直す分だけ、時間の上限をのばす（./local-user.ts の説明）
    test.setTimeout(60_000 + RATE_LIMIT_WAIT_MS);
    user = await ensureLocalUser("portal-e2e");
  });

  /** テスト用の利用者でログインして、トップに移るまで待つ */
  async function login(page: Page) {
    await page.goto("/login?next=%2F");
    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "ログイン", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  }

  test("「おかえりなさい」と、いま取り組んでいる試験のカードが最近解いた順に出る", async ({ page }) => {
    /*
      入口の一覧にない試験（API だけ先に足したときなど）の記録も1つまぜる。
      2026-12-13 から、一覧にない試験は数える前に外すので、カードもます目の枠（li）も2つだけになる（空のます目ができない）。
      as never ＝ 型（PortalExamId）にない試験の ID を、テストのためにわざと入れる書き方
    */
    await fakeOverview(page, {
      ...SAMPLE,
      exams: [...SAMPLE.exams, { ...SAMPLE.exams[0], exam: "not-in-list" as never, lastStudiedAt: "2026-11-30T01:00:00.000Z" }],
    });
    await login(page);
    const member = page.getByTestId("home-member");
    await expect(member).toBeVisible();
    // 記録のある人（ログインしている人）には、欄が「試験を選ぶ」の一覧より上に出る（2026-12-13。src/app/globals.css の portal-top）
    await expect(page.locator("html")).toHaveClass(/home-member/);
    expect((await member.boundingBox())!.y).toBeLessThan((await page.getByTestId("exam-picker").boundingBox())!.y);
    // 見出しの下に、前はページの上（ヒーロー）にあった一文が出る
    await expect(member.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
    await expect(member).toContainText("いま取り組んでいる試験の続きから、どうぞ。");
    await expect(page.getByTestId("home-streak")).toContainText("連続学習 4日・今日はまだ");
    await expect(page.getByTestId("home-guest")).toHaveCount(0);
    // 最近解いた順：AWS AI（11/29）→ 基本情報（11/28）。一覧にない試験は出ず、空の枠も残らない
    const cards = member.locator("[data-testid^='home-exam-']");
    await expect(cards).toHaveCount(2);
    await expect(member.locator("ul > li")).toHaveCount(2);
    // 2026-12-16：どの行の「続きを解く」も白い面にそろえた（開発者の指摘「G検定だけボタンの色が違う」）
    await expect(page.getByTestId("home-resume-aif")).not.toHaveClass(/bg-navy/);
    await expect(page.getByTestId("home-resume-fe")).not.toHaveClass(/bg-navy/);
    await expect(cards.nth(0)).toHaveAttribute("data-testid", "home-exam-aif");
    await expect(cards.nth(1)).toHaveAttribute("data-testid", "home-exam-fe");
    const fe = page.getByTestId("home-exam-fe");
    await expect(fe).toContainText("基本情報技術者試験 科目B");
    await expect(fe).toContainText("58%");
    await expect(fe).toContainText("あと50点");
    await expect(page.getByTestId("home-resume-fe")).toHaveAttribute("href", "https://study-shiken.com/fe/mock/3");
  });

  test("どの試験も解いていなければ、「まずは試験を選ぶ」の案内が出る", async ({ page }) => {
    await fakeOverview(page, { streak: null, exams: [] });
    await login(page);
    const empty = page.getByTestId("home-member-empty");
    await expect(empty).toBeVisible();
    await expect(empty.getByRole("link", { name: "まずは試験を選ぶ" })).toHaveAttribute("href", "#home-goal");
  });

  /*
    解いている途中の回（2026-12-06。getPortalOverview の inProgress）。全部の試験をまとめて、最後に触った順に、
    ホームでは「続きから」の箱と小さな行で、マイページでは横に流れるカードで出す。リンクは各試験のサイトの絶対 URL。
    本人の分だけ・数だけを返すことは、API の単体テスト apps/api/tests/in-progress.test.ts で確かめている。
  */
  test("解いている途中の回が、試験をまたいで最後に触った順のカードで、ホームとマイページに出る", async ({ page }) => {
    const item = (exam: "fe" | "clf", setId: string, title: string, answered: number, total: number, at: string, i: number) => ({
      exam,
      sessionId: `e2e-portal-${i}`,
      setId,
      title,
      mode: "mock" as const,
      answered,
      total,
      lastTouchedAt: at,
      deadline: null,
      href: `https://${exam}.study-shiken.com/sets/${setId}`,
    });
    await fakeOverview(page, {
      ...SAMPLE,
      inProgress: [
        item("clf", "clf-mock-02", "模擬試験 第2回", 30, 65, "2026-12-05T10:00:00.000Z", 0),
        item("fe", "mock-04", "模擬試験 第4回", 5, 20, "2026-12-04T10:00:00.000Z", 1),
      ],
    });
    await login(page);
    const strip = page.getByTestId("home-in-progress");
    await expect(strip).toBeVisible();
    await expect(strip.getByRole("heading", { name: "解いている途中" })).toBeVisible();
    // 2026-12-14 から：1つめは大きな「続きから」の箱（紺のボタン）、2つめからは小さな行（InProgressResume）
    const box = strip.getByTestId("home-resume");
    await expect(box).toContainText("CLF");
    await expect(box).toContainText("30 / 65 問 解答済み");
    await expect(box.getByRole("link", { name: "続きから解く：模擬試験 第2回" })).toHaveAttribute("href", "https://study-shiken.com/clf/sets/clf-mock-02");
    const rows = strip.getByTestId("home-resume-row");
    await expect(rows).toHaveCount(1);
    await expect(rows.nth(0)).toContainText("基本情報");
    // 紺のボタンは「続きから解く」の1つだけ。試験の行の「続きを解く」は白い面になる
    await expect(page.getByTestId("home-resume-aif")).not.toHaveClass(/bg-navy/);

    await page.goto("/mypage");
    await expect(page.getByTestId("portal-in-progress").getByTestId("portal-in-progress-card")).toHaveCount(2);
  });

  /*
    選ぶ・並べかえる（2026-12-14 開発者の依頼「表示するものを選べるように。カードを動かすように」）。
    保存の API（updatePortalHome）は偽のものにして、送った本文を確かめる（本人の分だけ書くことは apps/api/tests/portal-home.test.ts）。
  */
  test("「選ぶ・並べかえる」で、出す試験と並びを変えて保存できる（つまみをつかんで動かせる）", async ({ page }) => {
    await fakeOverview(page, SAMPLE);
    const sent: unknown[] = [];
    await page.route("**/api/v1/updatePortalHome", async (route) => {
      const body = route.request().postDataJSON() as { layout: unknown };
      sent.push(body.layout);
      await route.fulfill({ json: { homeLayout: body.layout } });
    });
    await login(page);
    const member = page.getByTestId("home-member");
    // はじめは最近解いた順：AWS AI → 基本情報
    await expect(member.locator("[data-testid^='home-exam-']").nth(0)).toHaveAttribute("data-testid", "home-exam-aif");

    await page.getByTestId("home-layout-edit").click();
    const editor = page.getByTestId("home-layout-editor");
    await expect(editor).toBeVisible();
    // つまみ（⠿）をつかんで、基本情報を AWS AI の上へ動かす
    const grip = page.getByTestId("home-editor-grip-fe");
    const target = (await page.getByTestId("home-editor-row-aif").boundingBox())!;
    const g = (await grip.boundingBox())!;
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(g.x + g.width / 2, target.y + 4, { steps: 6 });
    await page.mouse.up();
    await expect(editor.locator("[data-testid^='home-editor-row-']").nth(0)).toHaveAttribute("data-testid", "home-editor-row-fe");
    // AWS AI は出さない
    await page.getByTestId("home-editor-row-aif").getByRole("checkbox").uncheck();
    await editor.getByRole("button", { name: "保存する" }).click();

    await expect(editor).toHaveCount(0);
    expect(sent).toEqual([{ order: ["fe", "aif"], hidden: ["aif"] }]);
    const rows = member.locator("[data-testid^='home-exam-']");
    await expect(rows).toHaveCount(1);
    await expect(rows.nth(0)).toHaveAttribute("data-testid", "home-exam-fe");
    // 出していない試験があるので、マイページへの案内が出る
    await expect(member.getByRole("link", { name: "ほかの試験もマイページで見る" })).toBeVisible();

    // 「上へ」「下へ」のボタンでも動かせる。「最近解いた順に戻す」で、覚えた並べ方を消す（null を送る）
    await page.getByTestId("home-layout-edit").click();
    await page.getByRole("button", { name: "基本情報技術者試験 科目Bを下へ" }).click();
    await expect(editor.locator("[data-testid^='home-editor-row-']").nth(0)).toHaveAttribute("data-testid", "home-editor-row-aif");
    await editor.getByRole("button", { name: "最近解いた順に戻す" }).click();
    await expect(editor).toHaveCount(0);
    expect(sent[1]).toBeNull();
    await expect(rows).toHaveCount(2);
  });

  /*
    試験ごとの受験日（2026-12-14 開発者の依頼「マイページで試験日の管理ができるようにして」）。
    ホームには、いちばん近い受験日を1行出す。マイページでは、試験を選んで受験日を保存できる（保存の API は偽のもの）。
    本人の分だけ書くこと・日付の確かめは apps/api/tests/exam-dates.test.ts。
  */
  test("いちばん近い受験日がホームに出て、マイページで受験日を保存できる", async ({ page }) => {
    // 今日から 30 日後と 90 日後（テストを動かす日によらず、未来の日にする）
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
    await fakeOverview(page, { ...SAMPLE, examDates: [{ exam: "gk", date: day(90) }, { exam: "fe", date: day(30) }] });
    const sent: unknown[] = [];
    await page.route("**/api/v1/updateExamDate", async (route) => {
      const body = route.request().postDataJSON() as { exam: "aib"; date: string };
      sent.push(body);
      await route.fulfill({ json: { examDates: [{ exam: "fe", date: day(30) }, { exam: body.exam, date: body.date }] } });
    });
    await login(page);
    await expect(page.getByTestId("home-exam-date")).toContainText("基本情報の受験日まで あと30日");

    await page.goto("/mypage");
    const section = page.getByTestId("exam-dates");
    await expect(section.getByTestId("exam-date-fe")).toContainText("あと30日");
    await expect(section.getByTestId("exam-date-gk")).toContainText("あと90日");
    // 近い順（基本情報 → G検定）
    await expect(section.locator("[data-testid^='exam-date-']").first()).toHaveAttribute("data-testid", "exam-date-fe");
    await section.getByTestId("exam-date-exam").selectOption("aib");
    await section.getByTestId("exam-date-input").fill(day(60));
    await section.getByRole("button", { name: "保存する" }).click();
    await expect(section.getByTestId("exam-date-aib")).toContainText("あと60日");
    expect(sent).toEqual([{ exam: "aib", date: day(60) }]);
  });

  /*
    学習日記（2026-12-14 開発者の決定「入口にも出す」）。基本情報のサイトと同じ日記を、入口のマイページにも出す。
    日記の API（getMyStudyDiary・saveStudyDiary）は偽のもの。全部の試験を合わせて数えることは apps/api/tests/study-diary.test.ts。
  */
  test("マイページに学習日記が出て、今日の解いた数が出る。日記を保存できる", async ({ page }) => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
    await fakeOverview(page, SAMPLE);
    await page.route("**/api/v1/getMyStudyDiary", (route) =>
      route.fulfill({ json: { month: today.slice(0, 7), entries: [], daily: [{ date: today, answered: 12, correct: 9 }] } }),
    );
    const saved: unknown[] = [];
    await page.route("**/api/v1/saveStudyDiary", async (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      saved.push(body);
      await route.fulfill({ json: { date: body.date, minutes: body.minutes, mood: body.mood, memo: body.memo, updatedAt: new Date().toISOString() } });
    });
    await login(page);
    await page.goto("/mypage");
    const diary = page.getByTestId("study-diary");
    await expect(diary).toBeVisible();
    await expect(diary.getByTestId("diary-auto-record")).toContainText("12");
    await expect(diary.getByTestId("diary-auto-record")).toContainText("75");
    // 日記を書く（入力欄の名前は基本情報のサイトの日記と同じ）
    const write = diary.getByRole("button", { name: /日記を書く|書く/ }).first();
    if (await write.isVisible()) await write.click();
    await diary.getByLabel(/メモ/).fill("G検定の分野5を復習");
    await diary.getByRole("button", { name: "保存する" }).click();
    await expect.poll(() => saved.length).toBe(1);
    expect(saved[0]).toMatchObject({ date: today, memo: "G検定の分野5を復習" });
  });

  /*
    アイコンの画像（2026-12-14 開発者の決定「写真を上げる」）。API（getMyAvatar・updateAvatar・deleteAvatar）は偽のもの。
    ブラウザで 256×256 に小さくして送ること・消せることを確かめる。API 側の確かめは apps/api/tests/avatar.test.ts。
  */
  test("マイページでアイコンの画像を選ぶと、小さくして保存し、消すこともできる", async ({ page }) => {
    await fakeOverview(page, SAMPLE);
    await page.route("**/api/v1/getMyAvatar", (route) => route.fulfill({ json: { avatar: null } }));
    const sent: { mime: string; data: string }[] = [];
    await page.route("**/api/v1/updateAvatar", async (route) => {
      const body = route.request().postDataJSON() as { mime: string; data: string };
      sent.push(body);
      await route.fulfill({ json: { avatar: { ...body, updatedAt: new Date().toISOString() } } });
    });
    await page.route("**/api/v1/deleteAvatar", (route) => route.fulfill({ json: { avatar: null } }));
    await login(page);
    await page.goto("/mypage");
    const section = page.getByTestId("avatar-section");
    await expect(section.getByTestId("user-avatar-empty")).toBeVisible();
    // 1x1 の PNG（小さな見本の画像）を選ぶ
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await section.getByTestId("avatar-input").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: png });
    await expect.poll(() => sent.length).toBe(1);
    expect(["image/webp", "image/jpeg"]).toContain(sent[0].mime);
    await expect(section.getByTestId("user-avatar")).toBeVisible();
    // 送った画像は 256×256 になっている
    const size = await section.getByTestId("user-avatar").evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
    expect(size).toEqual([256, 256]);
    page.once("dialog", (d) => void d.accept());
    await section.getByRole("button", { name: "消す" }).click();
    await expect(section.getByTestId("user-avatar-empty")).toBeVisible();
  });

  test("保存した並べ方があれば、その順で出す", async ({ page }) => {
    await fakeOverview(page, { ...SAMPLE, homeLayout: { order: ["fe", "aif"], hidden: [] } });
    await login(page);
    const rows = page.getByTestId("home-member").locator("[data-testid^='home-exam-']");
    await expect(rows.nth(0)).toHaveAttribute("data-testid", "home-exam-fe");
    await expect(rows.nth(1)).toHaveAttribute("data-testid", "home-exam-aif");
  });

  test("解いている途中の回がなければ（前の API の形で inProgress がなくても）、その段は出ない", async ({ page }) => {
    await fakeOverview(page, SAMPLE);
    await login(page);
    await expect(page.getByTestId("home-member")).toBeVisible();
    await expect(page.getByTestId("home-in-progress")).toHaveCount(0);
  });
});
