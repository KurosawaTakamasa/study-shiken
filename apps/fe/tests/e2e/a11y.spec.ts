/*
  ================================================================
  アクセシビリティ（だれでも使えること）の確認（M5。手元の API〈cf dev〉が必要）
  ================================================================
  docs/design/guidelines.md の「操作のしやすさ」の節を、本物のブラウザで確かめます。
    1. axe で主な画面を調べ、重大度が serious・critical の問題が0件であること
       axe（アクス）＝ 画面の HTML を読んで、「ボタンに名前がない」「文字と背景の色の差が小さい」などの
       アクセシビリティの問題を自動で探す道具です（@axe-core/playwright は、それを Playwright から使うためのもの）。
       重大度（impact）は minor・moderate・serious・critical の4段階で、ここでは上の2つを0件にします。
    2. キーボードだけで操作できること
       マウスを使えない人や、読み上げソフトを使う人は、Tab キー（次の場所へ移動）・Enter・Space（押す）・
       Esc（閉じる）だけで操作します。そのため、クリックではなくキーを押してテストします。
    3. スマホ幅（375px）で、主な画面が横にはみ出さないこと

  ログインが必要な画面は、テスト用の利用者（fe-e2e-a11y）で開きます（tests/e2e/helpers/local-api.ts）。
  2026-11-16 に有料プランをやめたので、料金ページ（/pricing）と特定商取引法に基づく表記（/legal/tokushoho）は
  なくなり、調べる画面からも外しました。
*/
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { ensureTestUser, login as signInAs, type TestUser } from "./helpers/local-api";
import { ARTICLES } from "../../src/lib/articles";

/** ゲストで解くセット（練習 第1回。5問なので、短い時間で結果画面まで進める） */
const GUEST_SET_ID = "practice-01";

/**
  axe の検査から一旦外す規則（規則名 → 外す理由）。
  ここに足すときは、必ず理由を書き、あとで色やデザインを直したら消します。
*/
/*
  自動の検査で、わざと調べない規則（規則の名前 → 理由）。
  color-contrast（文字と背景の明るさの差）は、M5 で緑（--color-ok）を #177a42 に濃くして直したので、調べる。
  ここに足すときは、必ず理由と、いつ外すかを書く。
*/
const DISABLED_RULES: Record<string, string> = {};

/** ゲストでも開ける画面（URL と、読み込みが終わった目印にする要素） */
const PUBLIC_PAGES: { path: string; ready: (page: Page) => Locator }[] = [
  { path: "/", ready: (p) => p.getByRole("heading", { level: 1 }) },
  { path: "/mock", ready: (p) => p.locator('[data-set-id="mock-01"]') },
  { path: "/practice", ready: (p) => p.locator('[data-set-id="practice-01"]') },
  { path: "/sets/mock-01", ready: (p) => p.getByRole("button", { name: "開始する" }) },
  { path: "/single", ready: (p) => p.getByTestId("single-login") },
  // 今日のおすすめ問題（M11）。ゲストにも問題が出る。問題の枠が出たら読み込み済み
  { path: "/daily", ready: (p) => p.locator("article[data-question-id]") },
  // 法務ページは、2026-11-29 に入口のサイト（apps/portal）へ移した
  // 解説記事（表と目次がある。スマホ幅で表がはみ出さないことも、下の横スクロールの確認で見る）
  { path: "/articles", ready: (p) => p.getByRole("heading", { level: 1, name: "科目Bの解説記事" }) },
  /*
    各記事（2026-11-18 に6本増やして8本、2026-11-21 に2本増やして10本）。src/lib/articles.ts の ARTICLES から作るので、記事を足すと、ここでも自動で調べる。
    ...（スプレッド構文）＝ map で作った配列の中身を、この配列の中に1つずつ並べる書き方
  */
  ...ARTICLES.map((a) => ({
    path: `/articles/${a.slug}`,
    ready: (p: Page) => p.getByRole("heading", { level: 2, name: "目次" }),
  })),
  { path: "/login", ready: (p) => p.getByRole("heading", { level: 1 }) },
  // 退会したあとの画面（M6）。ログインしていなくても開ける
  { path: "/account-deleted", ready: (p) => p.getByRole("heading", { level: 1, name: "退会しました" }) },
];

let user: TestUser;

test.beforeAll(async () => {
  user = await ensureTestUser("e2e-a11y");
});

test.beforeEach(async ({ page }) => {
  // 解答中にページを離れるときの確認（beforeunload）などは、自動で「OK」にする
  page.on("dialog", (d) => d.accept());
});

/** ログイン画面から、テスト用の利用者でログインし、戻り先に移動するまで待つ（modes.spec.ts と同じ手順） */
async function login(page: Page, next: string) {
  // 共通のログイン画面（AuthScreen）から入力して、ログインが終わるまで待つ（tests/e2e/helpers/local-api.ts）
  await signInAs(page, user, next);
  await expect(page).toHaveURL(new RegExp(next));
  // URL だけでは、ログインに失敗して同じ画面に戻った場合と区別できないので、ログアウトのボタンで確かめる
  // ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
  // ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）
  await expect(page.getByRole("banner")).toHaveAttribute("data-auth", "authenticated");
}

/** ゲストで練習 第1回を始め、解答画面が出るまで待つ。解答画面の URL を返す */
async function startGuestExam(page: Page): Promise<string> {
  await page.goto(`/fe/sets/${GUEST_SET_ID}`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await expect(page.getByRole("button", { name: "ア", exact: true })).toBeVisible();
  return page.url();
}

/** 解答画面から、解答終了 → 提出して、ゲストの結果画面が出るまで待つ */
async function submitGuestExam(page: Page) {
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/guest/);
  await expect(page.getByTestId("score")).toBeVisible();
}

/**
 * axe で今の画面を調べ、serious・critical の問題が0件であることを確かめる。
 * 見つかった問題は、テストの報告（コンソール）に「規則名・重大度・件数・場所」で書き出す
 * （失敗したときに、どこを直せばよいかがすぐ分かるように）。
 *
 * @param page 調べるページ
 * @param name 報告に出す画面の名前
 */
async function expectNoSeriousViolations(page: Page, name: string) {
  /*
    ページの題名（<title>）が入るまで待つ。Next.js 16 は、題名などの情報（metadata）を、
    画面の本体のあとから流し込むことがあるので、すぐに調べると「<title> がない」と判定されることがある
    （2026-11-10 に1回だけ起きた。題名は少し待てば必ず入るので、利用者への影響はない）。
  */
  await expect(page).toHaveTitle(/.+/);
  const results = await new AxeBuilder({ page })
    // WCAG（ウェブのアクセシビリティの国際的な基準）2.1 の A・AA の規則で調べる
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .disableRules(Object.keys(DISABLED_RULES))
    .analyze();

  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  for (const v of results.violations) {
    console.log(
      `[axe] ${name} | ${v.id} | ${v.impact} | ${v.nodes.length}件 | ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(" "))
        .join(" , ")}`,
    );
  }
  expect(
    serious.map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help}`),
    `${name} に serious・critical の問題があります`,
  ).toEqual([]);
}

/**
 * Tab キーを押して、目当ての要素にフォーカスが来るまで進める。
 * フォーカス ＝ 「今キーボードで操作している場所」。Enter や Space は、フォーカスのある要素に届く。
 *
 * @param page 操作するページ
 * @param target フォーカスを当てたい要素
 * @param max Tab を押す回数の上限（これを超えたら、キーボードでは届かないとして失敗にする）
 */
async function tabTo(page: Page, target: Locator, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`Tab を ${max} 回押しても、目当ての要素にフォーカスが来ませんでした`);
}

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page, name: string) {
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(sizes.scroll, `${name} が横にはみ出しています（幅 ${sizes.scroll}px）`).toBeLessThanOrEqual(sizes.inner);
}

// ---------------------------------------------------------------
// 1. axe による自動の検査
// ---------------------------------------------------------------
test.describe("axe：serious・critical の問題が0件", () => {
  for (const p of PUBLIC_PAGES) {
    test(`${p.path}（ゲスト）`, async ({ page }) => {
      await page.goto(p.path === "/" ? "/fe" : `/fe${p.path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
      await expect(p.ready(page).first()).toBeVisible();
      await expectNoSeriousViolations(page, p.path);
    });
  }

  test("解答画面と、終了確認のダイアログ・結果画面（ゲスト）", async ({ page }) => {
    await startGuestExam(page);
    await expectNoSeriousViolations(page, "/exam（解答画面）");

    // ダイアログを開いた状態も調べる（開いたときだけ表示される部分があるため）
    await page.getByRole("button", { name: "解答終了" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoSeriousViolations(page, "/exam（終了確認ダイアログ）");
    await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();

    await expect(page).toHaveURL(/\/result\/guest/);
    await expect(page.getByTestId("score")).toBeVisible();
    await expectNoSeriousViolations(page, "/result/guest");
  });

  test("/mypage と /single（ログインした利用者）", async ({ page }) => {
    // ログインと、2つの画面の検査があるので、制限時間を長めにする
    test.setTimeout(150_000);
    await login(page, "/mypage");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoSeriousViolations(page, "/mypage");

    await page.goto("/fe/single");
    await expect(page.getByTestId("single-overview")).toBeVisible();
    await expectNoSeriousViolations(page, "/single（ログインした利用者）");
  });

  test("/mypage/delete（退会の確認画面。ログインした利用者）", async ({ page }) => {
    test.setTimeout(150_000);
    await login(page, "/mypage/delete");
    await expect(page.getByRole("heading", { level: 1, name: "退会の手続き" })).toBeVisible();
    /*
      「退会する」ボタンは押さない（押すと、共有のテスト用の利用者 e2e-a11y が本当に消えてしまうため）。
      チェックを入れる前（ボタンが押せない状態）と、入れたあと（押せる状態）の両方を調べる。
      押せないボタンも、読み上げソフトには「押せない」と伝わる必要があるので、どちらの状態も確かめる。
    */
    await page.waitForLoadState("networkidle");
    await expectNoSeriousViolations(page, "/mypage/delete（チェック前）");
    await page.getByLabel("上の内容を理解しました").check();
    const deleteButton = page.getByRole("button", { name: "退会する", exact: true });
    await expect(deleteButton).toBeEnabled();
    /*
      ボタンは、押せない（薄い）状態から押せる状態へ、0.15秒かけて色が変わる（packages/ui/src/Button.tsx の transition）。
      変わっている途中に検査すると、薄い文字のまま「文字と背景の色の差が足りない」と判定されるので、
      薄さ（opacity）が 1 になる＝変わり終わるのを待ってから検査する
    */
    await expect(deleteButton).toHaveCSS("opacity", "1");
    await expectNoSeriousViolations(page, "/mypage/delete（チェック後）");
  });
});

// ---------------------------------------------------------------
// 2. キーボードだけで操作できること
// ---------------------------------------------------------------
test.describe("キーボードだけで操作できる", () => {
  test("トップから、Tab と Enter で模擬試験の一覧へ移動できる", async ({ page }) => {
    await page.goto("/fe");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // トップのデザインは作り直し中なので、リンクの文字ではなく行き先（href）で探す
    const link = page.locator('main a[href="/fe/mock"]').first();
    await tabTo(page, link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/mock$/);
    await expect(page.locator('[data-set-id="mock-01"]')).toBeVisible();

    // 一覧から、セットの開始画面へも Tab と Enter で進める
    await tabTo(page, page.locator('[data-set-id="mock-01"]'));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/sets\/mock-01/);
  });

  test("解答画面：解答ボタンを Tab で選び、Enter・Space で押せる。問題番号の一覧から移動できる", async ({ page }) => {
    await startGuestExam(page);

    // ア を Enter で押す
    const a = page.getByRole("button", { name: "ア", exact: true });
    await tabTo(page, a);
    await page.keyboard.press("Enter");
    await expect(a).toHaveAttribute("aria-pressed", "true");

    // イ を Space で押す（ボタンは Enter と Space のどちらでも押せるのが決まり）
    const i = page.getByRole("button", { name: "イ", exact: true });
    await tabTo(page, i);
    await page.keyboard.press("Space");
    await expect(i).toHaveAttribute("aria-pressed", "true");
    await expect(a).toHaveAttribute("aria-pressed", "false");

    // 問題番号の一覧（大きい画面では最初から出ている）から、問3 へ移動する
    await tabTo(page, page.getByTestId("nav-3"));
    await page.keyboard.press("Enter");
    await expect(page.getByText("問3 / 5")).toBeVisible();
    await expect(page.getByTestId("nav-3")).toHaveAttribute("aria-current", "step");
  });

  test("解答終了の確認：Tab がダイアログの外に出ず、Esc で閉じられる", async ({ page }) => {
    const examUrl = await startGuestExam(page);

    const finish = page.getByRole("button", { name: "解答終了" });
    await tabTo(page, finish);
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    /*
      何回 Tab を押しても、フォーカスは後ろの画面（解答ボタンなど）に移らないことを確かめる。
      ConfirmDialog は HTML の <dialog> を showModal() で開いている。このとき、後ろの画面は
      inert（＝ 操作もフォーカスもできない状態）になるが、ブラウザの決まりでは、ダイアログの最後のボタンの
      次に、ブラウザ自身の部分（アドレスバーなど）へ一度フォーカスが移り、もう一度 Tab を押すと
      ダイアログの最初のボタンに戻る。このとき、ページの中では document.activeElement が <body> になる。
      そのため「ダイアログの中か、<body>（＝ ページの外のブラウザ部分）」なら外に出ていないとみなし、
      さらに、Tab を押し続けると、またダイアログの中に戻ってくることを確かめる。
    */
    let cameBack = 0;
    for (let n = 0; n < 6; n++) {
      await page.keyboard.press("Tab");
      const where = await dialog.evaluate((d) =>
        d.contains(document.activeElement) ? "inside" : document.activeElement === document.body ? "browser" : "outside",
      );
      expect(where, `Tab を ${n + 1} 回押したら、フォーカスが後ろの画面に移りました`).not.toBe("outside");
      if (where === "inside") cameBack++;
    }
    expect(cameBack, "Tab を押しても、フォーカスがダイアログの中に戻ってきません").toBeGreaterThanOrEqual(3);

    // Esc で閉じ、解答画面のまま（提出されていない）
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect(page.url()).toBe(examUrl);
  });
});

// ---------------------------------------------------------------
// 3. スマホ幅（375px）で横にはみ出さない
// ---------------------------------------------------------------
test.describe("スマホ幅（375px）で横にはみ出さない", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  for (const p of PUBLIC_PAGES) {
    test(`${p.path}（ゲスト）`, async ({ page }) => {
      await page.goto(p.path === "/" ? "/fe" : `/fe${p.path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
      await expect(p.ready(page).first()).toBeVisible();
      await expectNoOverflow(page, p.path);
    });
  }

  test("解答画面・結果画面（ゲスト）", async ({ page }) => {
    await startGuestExam(page);
    await expectNoOverflow(page, "/exam");
    await submitGuestExam(page);
    await expectNoOverflow(page, "/result/guest");
  });

  test("/mypage（ログインした利用者）", async ({ page }) => {
    test.setTimeout(120_000);
    await login(page, "/mypage");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoOverflow(page, "/mypage");
  });
});
