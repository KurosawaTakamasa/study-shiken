/*
  ================================================================
  学習日記（M15）の通し確認（ログインのテストは sandbox のバックエンドが必要）
  ================================================================
  docs/spec/03-features.md 11章を、本物のブラウザで確かめます。
    1. ゲスト：マイページの「学習日記」の欄に、ログインの案内だけが出る（入力欄は出ない）。
       axe（アクセシビリティの自動検査）で serious・critical の問題がない。375px で横にはみ出さない
    2. ログインした利用者：
       - 今日の日記（30分・◎・メモに <b>太字</b>）を書くと「保存しました」と出て、再読み込みしても残る。
         メモは HTML として読まれず、文字のまま出る。カレンダーの今日に「日記あり」が付く
       - カレンダーで前の日を選んで書き、書き直せる
       - 1問ずつモードで1問解くと、今日の自動の記録の「解いた問題」が1増える
       - 結果画面の「日記に書く」から、その日が開いた日記の欄へ移る。練習を提出すると、解いた問題がセットの問題の数だけ増える
       - 前の日に提出した受験の「日記に書く」（画面の中の移動）で、前の日の日記が開く
       - 3つとも空にして保存すると、その日の日記が消え、入力欄に戻り、カレンダーの ✎ が消える
       - 保存に失敗したとき（通信のエラー・サーバーの日本語の理由）に、理由に合った文が出て、入力した値が残る
       - 時間に数字でない文字（1e）を書くと、その場でお知らせが出て、保存されない
       - キーボードだけで「保存 → 書き直す → やめる」をしても、フォーカスが見失われない。
         カレンダーで日を選ぶと、日記の欄の見出しにフォーカスが移る
       - axe で serious・critical の問題がない（入力欄が出ている状態と、保存した内容が出ている状態）
       - 375px で横にはみ出さない

  ■ ゲストのテストは、sandbox がなくても通るようにしています
    ログインのテストに要る利用者（ensureTestUser）は、AWS の管理者の権限で sandbox の Cognito に作るので、
    ゲストのテストと同じ場所（ファイルの一番外の beforeAll）で作ると、AWS に入れないときにゲストのテストまで落ちます。
    そこで、利用者を作る beforeAll は「ログインした利用者」の describe の中にだけ置いています。

  毎回「まだ日記を書いていない」状態から始めるため、テストの前に、この利用者の今日と昨日の日記を、
  管理者の権限で消します（テスト用の利用者は tests/integration/test-users.ts）。
*/
import AxeBuilder from "@axe-core/playwright";
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { expect, test, type Page } from "@playwright/test";

import fs from "node:fs";
import path from "node:path";

import { addDays, jstDate } from "../../shared/date";
import { diaryId } from "../../shared/study-diary";
import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "../integration/test-users";

/** axe（アクセシビリティの自動検査）を流し、serious・critical の問題の一覧を返す（a11y.spec.ts と同じタグ） */
async function seriousAxeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    // 失敗したときに、どの要素かが分かるように、要素の場所（target）も添える
    .map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help} ${v.nodes.map((n) => n.target.join(" ")).join("、")}`);
}

/** 練習 第1回の問題の数（手元のセットのファイル content/sets/sets.json から読む。tests/integration/mypage.test.ts と同じ） */
function practiceQuestionCount(): number {
  const file = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"));
  return file.sets.find((s: { id: string }) => s.id === "practice-01").questionIds.length;
}

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

// ---------------------------------------------------------------
// ゲスト（sandbox がなくても通る）
// ---------------------------------------------------------------

test("ゲスト：学習日記の欄に、ログインの案内だけが出る", async ({ page }) => {
  await page.goto("/mypage");
  const diary = page.getByTestId("study-diary");
  await expect(diary.getByRole("heading", { name: "学習日記" })).toBeVisible();
  await expect(page.getByTestId("study-diary-login")).toContainText("ログインすると、学習日記を書けます");
  await expect(diary.getByRole("link", { name: "ログインして学習日記を書く" })).toHaveAttribute(
    "href",
    "/login?next=/mypage",
  );
  // すぐ上の成績の案内と同じ名前のボタンを、日記の欄にもう1つ並べない（同じ名前のリンクが続くと読みにくいため）
  await expect(diary.getByRole("link", { name: "ログイン・新規登録" })).toHaveCount(0);
  // ゲストには、入力欄もカレンダーも出さない（書いても保存できないため）
  await expect(diary.locator("textarea")).toHaveCount(0);
  await expect(page.getByTestId("diary-calendar")).toHaveCount(0);
});

test("ゲスト：マイページに、axe の serious・critical の問題がない", async ({ page }) => {
  await page.goto("/mypage");
  await expect(page.getByTestId("study-diary-login")).toBeVisible();
  // 題名（<title>）は画面の本体のあとから入ることがあるので、入るまで待つ（a11y.spec.ts と同じ理由）
  await expect(page).toHaveTitle(/.+/);
  expect(await seriousAxeViolations(page)).toEqual([]);
});

test.describe("ゲスト・スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("学習日記の案内が出ても、マイページが横にはみ出さない", async ({ page }) => {
    await page.goto("/mypage");
    await expect(page.getByTestId("study-diary-login")).toBeVisible();
    await expectNoOverflow(page);
  });
});

// ---------------------------------------------------------------
// ログインした利用者（sandbox が必要）
// ---------------------------------------------------------------

test.describe("ログインした利用者", () => {
  /** 日記を書く利用者 */
  let member: TestUser;

  test.beforeAll(async () => {
    member = await ensureTestUser("e2e-diary-member");
  });

  test.beforeEach(async ({ page }) => {
    // 確認ダイアログ（解答終了の確認など）は、自動で「OK」にする
    page.on("dialog", (d) => d.accept());
    await resetDiary(member.sub);
  });

  /** この利用者の今日と昨日の日記を消して、まだ書いていない状態にする（テストで書くのはこの2日だけ） */
  async function resetDiary(sub: string) {
    const { ddb } = adminDdb();
    const table = sandboxTables(["StudyDiary"]).StudyDiary;
    const today = jstDate(new Date());
    for (const date of [today, addDays(today, -1)]) {
      await ddb.send(new DeleteCommand({ TableName: table, Key: { id: diaryId(sub, date) } }));
    }
  }

  /** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ（mypage.spec.ts と同じ手順） */
  async function login(page: Page, user: TestUser, next: string) {
    await page.goto(`/login?next=${next}`);
    await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "サインイン" }).first().click();
    // ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
    // ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）
    await expect(page.getByRole("banner")).toHaveAttribute("data-auth", "authenticated");
  }

  /** カレンダーの、その日のボタン */
  function dayButton(page: Page, date: string) {
    return page.getByTestId("diary-calendar").locator(`button[data-date="${date}"]`);
  }

  /** 選んでいる日の自動の記録から、「解いた問題」の数を読む（まだ解いていなければ 0） */
  async function answeredCount(page: Page): Promise<number> {
    const text = (await page.getByTestId("diary-auto-record").textContent()) ?? "";
    const m = text.match(/解いた問題\s*(\d+)\s*問/);
    return m ? Number(m[1]) : 0;
  }

  test("今日の日記を書くと保存され、再読み込みしても残る。メモは文字のまま出る", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    await expect(day.getByRole("heading", { name: "今日の日記を書く" })).toBeVisible();

    await day.getByLabel("勉強した時間").fill("30");
    await day.getByRole("button", { name: "◎ よくできた" }).click();
    await expect(day.getByRole("button", { name: "◎ よくできた" })).toHaveAttribute("aria-pressed", "true");
    await day.getByLabel("メモ").fill("<b>太字</b>\n2行目");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("保存しました");

    // 再読み込みしても残る（サーバーに保存されている）
    await page.reload();
    const memo = page.getByTestId("diary-view-memo");
    await expect(memo).toContainText("<b>太字</b>");
    // HTML として読まれていない（<b> の要素ができていない）
    await expect(memo.locator("b")).toHaveCount(0);
    await expect(page.getByTestId("diary-view")).toContainText("30分");
    await expect(page.getByTestId("diary-view")).toContainText("◎ よくできた");

    // カレンダーの今日に「日記あり」
    const today = jstDate(new Date());
    await expect(dayButton(page, today)).toHaveAccessibleName(/日記あり/);
  });

  test("カレンダーで前の日を選んで書き、書き直せる", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const yesterday = addDays(jstDate(new Date()), -1);

    // 昨日が先月なら、カレンダーを前の月にしてから選ぶ
    if (yesterday.slice(0, 7) !== jstDate(new Date()).slice(0, 7)) {
      await page.getByRole("button", { name: "前の月" }).click();
    }
    await dayButton(page, yesterday).click();
    await expect(dayButton(page, yesterday)).toHaveAttribute("aria-pressed", "true");

    const day = page.getByTestId("diary-day");
    await expect(day.getByRole("heading", { name: /の日記$/ })).toBeVisible();
    await day.getByLabel("勉強した時間").fill("45");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("保存しました");
    await expect(page.getByTestId("diary-view")).toContainText("45分");

    // 書き直す
    await day.getByRole("button", { name: "書き直す" }).click();
    await day.getByLabel("勉強した時間").fill("60");
    await day.getByRole("button", { name: "△ むずかしかった" }).click();
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-view")).toContainText("1時間");
    await expect(page.getByTestId("diary-view")).toContainText("△ むずかしかった");
    await expect(dayButton(page, yesterday)).toHaveAccessibleName(/日記あり/);
  });

  test("1問ずつモードで1問解くと、今日の自動の記録が1問増える", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    const before = await answeredCount(page);

    await page.goto("/single");
    await page.getByRole("button", { name: "開始する" }).click();
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    await expect(page.getByTestId("single-verdict")).toContainText(/正解です|不正解です/);

    await page.goto("/mypage");
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    // expect.poll ＝ 値が期待どおりになるまで、関数を何回か呼び直して待つ（読み込みの途中で比べないように）
    await expect.poll(() => answeredCount(page)).toBe(before + 1);
  });

  /**
   * 練習 第1回を、何も答えずに提出し、結果画面に移るまで待つ（mypage.spec.ts の solvePracticeOnce と同じ手順）。
   *
   * @returns 結果画面の受験ID
   */
  async function submitPracticeOnce(page: Page): Promise<string> {
    await page.goto("/sets/practice-01");
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page).toHaveURL(/\/exam\//);
    await page.getByRole("button", { name: "解答終了" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
    await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);
    return new URL(page.url()).pathname.split("/").pop() as string;
  }

  test("結果画面の「日記に書く」から、その日が開いた日記の欄へ移る。解いた問題がセットの問題の数だけ増える", async ({
    page,
  }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    const before = await answeredCount(page);

    await submitPracticeOnce(page);
    await page.getByTestId("result-diary-link").click();
    const today = jstDate(new Date());
    await expect(page).toHaveURL(new RegExp(`/mypage\\?diaryDate=${today}#study-diary`));
    const heading = page.getByTestId("diary-day").getByRole("heading", { name: "今日の日記を書く" });
    await expect(heading).toBeVisible();
    await expect(heading).toBeInViewport();
    // 練習の提出（submitAttempt）は、答えなかった問題も1問ずつ「解いた」に数える
    await expect.poll(() => answeredCount(page)).toBe(before + practiceQuestionCount());
  });

  test("前の日に提出した受験の「日記に書く」（画面の中の移動）で、前の日の日記が開く", async ({ page }) => {
    /*
      Next.js の <Link> での移動では、ブラウザの URL が書き換わるのが、新しいページを描いたあとになります。
      そのとき URL の diaryDate を見落とさないか（StudyDiarySection の useRequestedDate）を確かめます。
      前の日の受験を本当に作るのはむずかしいので、提出したあと、このタブの sessionStorage に入っている結果の
      提出日時（submittedAt）を昨日の昼に書き換え、結果画面を開き直して、そのリンクを押します。
    */
    await login(page, member, "/mypage");
    const attemptId = await submitPracticeOnce(page);
    const yesterday = addDays(jstDate(new Date()), -1);
    await page.evaluate(
      ([key, iso]) => {
        const saved = JSON.parse(window.sessionStorage.getItem(key) as string);
        saved.submittedAt = iso;
        window.sessionStorage.setItem(key, JSON.stringify(saved));
      },
      [`kamokub:attempt-result:${attemptId}`, `${yesterday}T03:00:00.000Z`] as const,
    );
    await page.reload();

    await page.getByTestId("result-diary-link").click();
    await expect(page).toHaveURL(new RegExp(`/mypage\\?diaryDate=${yesterday}#study-diary`));
    const day = page.getByTestId("diary-day");
    await expect(day.getByRole("heading", { name: /の日記$/ })).toBeVisible();
    await expect(day.getByRole("heading", { name: "今日の日記を書く" })).toHaveCount(0);
    await expect(dayButton(page, yesterday)).toHaveAttribute("aria-pressed", "true");
  });

  test("3つとも空にして保存すると、その日の日記が消え、入力欄に戻り、カレンダーの ✎ が消える", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const today = jstDate(new Date());
    const day = page.getByTestId("diary-day");

    await day.getByLabel("勉強した時間").fill("20");
    await day.getByLabel("メモ").fill("消すための日記");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-view")).toContainText("20分");
    await expect(dayButton(page, today)).toHaveAccessibleName(/日記あり/);

    await day.getByRole("button", { name: "書き直す" }).click();
    await day.getByLabel("勉強した時間").fill("");
    await day.getByLabel("メモ").fill("");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("この日の日記を消しました");
    // 入力欄に戻り（保存した内容の表示はない）、カレンダーの「日記あり」が消える
    await expect(day.getByLabel("勉強した時間")).toBeVisible();
    await expect(page.getByTestId("diary-view")).toHaveCount(0);
    await expect(dayButton(page, today)).not.toHaveAccessibleName(/日記あり/);

    // 再読み込みしても、まだ書いていない状態のまま（サーバーからも消えている）
    await page.reload();
    await expect(page.getByTestId("diary-day").getByLabel("勉強した時間")).toBeVisible();
    await expect(page.getByTestId("diary-view")).toHaveCount(0);
  });

  test("まだ書いていない日に、3つとも空のまま保存すると「保存しませんでした」と出る", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("書いた項目がないので、保存しませんでした");
    await expect(page.getByTestId("diary-status")).not.toContainText("消しました");
  });

  test("保存に失敗したとき、理由に合った文が出て、入力した値が残る", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    await day.getByLabel("勉強した時間").fill("40");
    await day.getByLabel("メモ").fill("失敗しても消えないメモ");

    /*
      page.route ＝ ブラウザが送る通信を、テストの側で横取りして、好きな返事にするしくみ。
      AppSync（/graphql）への通信のうち、saveStudyDiary だけを横取りします。
    */
    let mode: "abort" | "server" = "abort";
    await page.route("**/graphql", async (route) => {
      if (!route.request().postData()?.includes("saveStudyDiary")) return route.continue();
      if (mode === "abort") return route.abort("failed");
      // サーバー（Lambda）が日本語の理由で断ったときの形
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: { saveStudyDiary: null },
          errors: [{ message: "日記を書けるのは、365日前までです", errorType: "Lambda:Unhandled" }],
        }),
      });
    });

    // 1) 通信のエラー：「通信の状態を確かめて…」
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(day.getByRole("alert")).toContainText("保存できませんでした。通信の状態を確かめて");
    await expect(day.getByLabel("勉強した時間")).toHaveValue("40");
    await expect(day.getByLabel("メモ")).toHaveValue("失敗しても消えないメモ");

    // 2) サーバーの日本語の理由：その理由が出て、「通信」の文は出ない
    mode = "server";
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(day.getByRole("alert")).toContainText("保存できませんでした。日記を書けるのは、365日前までです。");
    await expect(day.getByRole("alert")).not.toContainText("通信");
    await expect(day.getByLabel("勉強した時間")).toHaveValue("40");
    await expect(page.getByTestId("diary-view")).toHaveCount(0);
  });

  test("時間に数字でない文字（1e）を書くと、その場でお知らせが出て、保存されない", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    // まず 45分 で保存しておき、書き直しで打ちまちがえたときに、45分 が消えないことを確かめる
    await day.getByLabel("勉強した時間").fill("45");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-view")).toContainText("45分");

    await day.getByRole("button", { name: "書き直す" }).click();
    await day.getByLabel("勉強した時間").fill("1e");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(day.getByRole("alert")).toContainText("数字（0〜1440の整数）で書けます");

    // 保存されていない（再読み込みすると 45分 のまま）
    await page.reload();
    await expect(page.getByTestId("diary-view")).toContainText("45分");
  });

  test("キーボードだけで保存・書き直す・やめるをしても、フォーカスが見失われない", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    await day.getByLabel("勉強した時間").fill("15");

    // 「保存する」に Enter → 保存した内容に入れ替わり、「書き直す」にフォーカスが移る
    await day.getByRole("button", { name: "保存する" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("diary-view")).toContainText("15分");
    const edit = day.getByRole("button", { name: "書き直す" });
    await expect(edit).toBeFocused();

    // 「書き直す」に Enter → 入力欄に入れ替わり、最初の入力欄（勉強した時間）にフォーカスが移る
    await page.keyboard.press("Enter");
    await expect(day.getByLabel("勉強した時間")).toBeFocused();

    // 「やめる」に Enter → 保存した内容に戻り、「書き直す」にフォーカスが戻る
    await day.getByRole("button", { name: "やめる" }).focus();
    await page.keyboard.press("Enter");
    await expect(edit).toBeFocused();

    // 書き直して保存しても、「書き直す」にフォーカスが戻る
    await page.keyboard.press("Enter");
    await page.keyboard.press("End"); // 文字の終わりへ動かしてから書き足す
    await page.keyboard.type("0"); // 15 → 150
    await day.getByRole("button", { name: "保存する" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("diary-view")).toContainText("2時間30分");
    await expect(edit).toBeFocused();
    // ページの先頭（body）に落ちていない
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  });

  test("カレンダーで日を選ぶと、日記の欄の見出しにフォーカスが移る", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    /*
      上の欄（成績の概要など）が読み込み中のまま押すと、押したあとで上の欄が伸びて、見出しが下にずれてしまう。
      実際に使うときと同じように、読み込みが終わってから押す
    */
    await expect(page.getByText("成績を読み込んでいます…")).toHaveCount(0);
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    const yesterday = addDays(jstDate(new Date()), -1);
    if (yesterday.slice(0, 7) !== jstDate(new Date()).slice(0, 7)) {
      await page.getByRole("button", { name: "前の月" }).click();
    }
    await dayButton(page, yesterday).click();
    const heading = page.getByTestId("diary-day").getByRole("heading", { name: /の日記$/ });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });

  test("日記の欄に、axe の serious・critical の問題がない（入力欄と、保存した内容の両方）", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    await expect(page.getByTestId("diary-calendar")).toBeVisible();
    await expect(page.getByTestId("diary-day").getByLabel("勉強した時間")).toBeVisible();
    await expect(page).toHaveTitle(/.+/);
    // 1) 入力欄が出ている状態
    expect(await seriousAxeViolations(page)).toEqual([]);

    // 2) 保存した内容が出ている状態
    const day = page.getByTestId("diary-day");
    await day.getByLabel("勉強した時間").fill("30");
    await day.getByRole("button", { name: "○ ふつう" }).click();
    await day.getByLabel("メモ").fill("axe の確認");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-view")).toBeVisible();
    expect(await seriousAxeViolations(page)).toEqual([]);
  });

  test.describe("スマホ幅（375px）", () => {
    test.use({ viewport: { width: 375, height: 740 } });

    test("日記の欄とカレンダーが、横にはみ出さない", async ({ page }) => {
      await login(page, member, "/mypage");
      await page.goto("/mypage");
      await expect(page.getByTestId("diary-day")).toBeVisible();
      await expect(page.getByTestId("diary-calendar")).toBeVisible();
      await expectNoOverflow(page);
      await page.getByTestId("study-diary").screenshot({ path: "test-results/diary-375.png" });
      // スマホ幅でも、axe の serious・critical の問題がない
      expect(await seriousAxeViolations(page)).toEqual([]);
    });
  });
});
