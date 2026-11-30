/*
  ================================================================
  マイページ（M9）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 4-2・4-3 と、amplify/data/resource.ts の getReview・getMyStats・updateMySettings を確かめます。

    2026-11-16 に有料プランをやめ、すべて無料にしました。それまでの「無料会員は直近1回だけ」
    「解約したあとは summary（解説なし）」といった区別はなくなり、ログインした人ならだれでも
    自分の記録をすべて見られます（以前の版はブランチ paid-version に残しています）。

    1. getReview（過去の受験の見直し）
       - 他人の受験は「見つかりません」（中身は返らない）
       - 自分の受験は、直近でないものも、以前の有料セットのものも full（正解・解説あり）
    2. getMyStats（マイページの成績）
       - 履歴が新しい順、模擬試験の得点の推移、分野別・難易度別の正答率、間違えた問題が入る
       - 有料会員かどうかを表す premium の項目は、もう返さない
       - 正解・解説（QuestionKey）の中身は含まれない
    3. updateMySettings（受験日の保存）
       - 正しい日付は保存され、本人の UserSettings で読める（他人からは読めない）
       - 形の誤り・過去の日付は断られる。null で削除できる。ゲストは呼べない
       - クライアントから UserSettings を直接作る・書き換える API はない
    2.5 getMyStats の「1問ずつの記録」（single。2026-11-30）
       - 1問ずつで間違えると一覧に入り、正解すると消える。受験の記録は数えない。本人の分だけ。ゲストは呼べない
    4. updateFontScale（文字の大きさの保存。M5。受験日と別の API にした理由は update-my-settings/handler.ts）
       - 80〜150 の10刻みは保存され、本人の UserSettings で読める
       - 範囲の外・10刻みでない値（75・155・85）は断られ、保存済みの値は変わらない
       - fontScale だけ送っても examDate は消えない。examDate だけ送っても fontScale は消えない
       - null を送ると、その項目だけが消える

  受験の記録は、画面と同じ本物の API（startSession → submitAttempt）で作ります。
  テスト用の利用者は、ほかのテストと混ざらないように、マイページ専用の名前で作ります。
*/

import fs from "node:fs";
import path from "node:path";

import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { addDays, jstDate } from "../../shared/date";
import type { MyStats, ReviewResponse } from "../../shared/types/mypage";

import { ensureTestUser, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const FIRST_SET = "mock-01"; //       模擬試験 第1回（20問）
const SECOND_SET = "mock-02"; //      模擬試験 第2回（以前は有料セットだった）
const PRACTICE_SET = "practice-01"; // 練習（5問。得点なし）

/** API の結果からデータを取り出す。エラーなら例外にする（Lambda のメッセージ付き） */
function unwrap(res: { data?: unknown; errors?: { message: string }[] }): Record<string, unknown> {
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as Record<string, unknown>;
}

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut();
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/** セットの問題IDの一覧を、手元のセットのファイル（content/sets/sets.json）から読む */
function questionIdsOf(setId: string): string[] {
  const file = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"));
  return file.sets.find((s: { id: string }) => s.id === setId).questionIds;
}

/** 手元の正解のファイルから、正解の記号を読む（テストの答え合わせ用。正解はテストの側だけが知っている） */
function answerOf(questionId: string): string {
  return JSON.parse(fs.readFileSync(path.join("content", "questions", "key", `${questionId}.json`), "utf8")).answer;
}

/** わざとまちがえる答え（正解がアならイ、それ以外ならア） */
function wrongAnswerOf(questionId: string): string {
  return answerOf(questionId) === "ア" ? "イ" : "ア";
}

/**
 * ログイン中の利用者で、セットを解いて提出する（本物の API：startSession → submitAttempt）。
 *
 * @param setId セットのID
 * @param answers 出題順の答え（未解答は null）
 * @param minutes 試験時間（分）。練習の「制限なし」なら null
 * @returns 受験ID・得点・提出日時
 */
async function solve(setId: string, answers: (string | null)[], minutes: number | null = 100) {
  const started = unwrap(await client.mutations.startSession({ setId, minutes }));
  const res = unwrap(
    await client.mutations.submitAttempt({ sessionId: started.sessionId as string, answers: JSON.stringify(answers) }),
  );
  const result = res.result as { score: number | null; correctCount: number };
  return { attemptId: res.attemptId as string, score: result.score, submittedAt: res.submittedAt as string };
}

/** getReview を呼ぶ（エラーなら例外） */
async function review(attemptId: string): Promise<ReviewResponse> {
  return unwrap(await client.queries.getReview({ attemptId })) as unknown as ReviewResponse;
}

/** getMyStats を呼ぶ（エラーなら例外） */
async function myStats(): Promise<MyStats> {
  return unwrap(await client.queries.getMyStats()) as unknown as MyStats;
}

/** 正解・解説（QuestionKey）にだけある項目の名前。これが JSON に含まれていたら、解説が漏れている */
const KEY_FIELDS = /"aim"|"choiceNotes"|"expl"|"traceTable"/;

/*
  有料プランがなくなったので、「無料会員」「有料会員」の区別はありません。
  ログインした利用者と、「他人のデータを読めないか」を確かめるための別の利用者の2人を使います。
*/
let member: TestUser; // ログインした利用者
let other: TestUser; //  別の利用者

beforeAll(async () => {
  [member, other] = await Promise.all([ensureTestUser("mypage-member"), ensureTestUser("mypage-other")]);
}, 60_000);

// ---------------------------------------------------------------
// getReview（過去の受験の見直し）
// ---------------------------------------------------------------

describe("getReview：他人の受験", () => {
  it("他人の受験IDを指定しても「見つかりません」で、中身は返らない", async () => {
    await loginAs(member);
    const { attemptId } = await solve(FIRST_SET, Array(20).fill("ア"));

    await loginAs(other);
    const res = await client.queries.getReview({ attemptId });
    expect(res.errors?.[0]?.message).toMatch(/見つかりません/);
    // エラーのときに、得点や正解などのデータが一緒に返っていない
    expect(res.data ?? null).toBeNull();
  });

  it("存在しない受験IDも「見つかりません」", async () => {
    await loginAs(other);
    await expect(review("no-such-attempt-0000")).rejects.toThrow(/見つかりません/);
  });

  it("ゲスト（identityPool）は呼べない", async () => {
    await signOut();
    await expect(
      client.queries.getReview({ attemptId: "x" }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toBeTruthy();
  });
});

describe("getReview と getMyStats：ログインした利用者", () => {
  let first: { attemptId: string; score: number | null; submittedAt: string }; //  全部「ア」
  let second: { attemptId: string; score: number | null; submittedAt: string }; // 全部まちがえる
  let practice: { attemptId: string; score: number | null; submittedAt: string }; // 練習（得点なし）

  beforeAll(async () => {
    await loginAs(member);
    first = await solve(FIRST_SET, Array(20).fill("ア"));
    // 2回目は、全部わざとまちがえる（間違えた問題の一覧に、必ず出るように）
    second = await solve(SECOND_SET, questionIdsOf(SECOND_SET).map(wrongAnswerOf));
    practice = await solve(PRACTICE_SET, Array(5).fill("ア"), null);
  }, 120_000);

  /*
    以前は、無料会員は「直近1回」しか見直せませんでした。今はだれでも、自分の受験ならすべて
    正解・解説つき（full）で見直せます。直近でない1回目の受験で、それを確かめます。
  */
  it("直近でない前の受験も full（正解・解説あり）", async () => {
    await loginAs(member);
    const r = await review(first.attemptId);
    expect(r.level).toBe("full");
    if (r.level !== "full") return;
    expect(r.attemptId).toBe(first.attemptId);
    expect(r.setId).toBe(FIRST_SET);
    expect(r.bodies).toHaveLength(20);
    expect(r.keys).toHaveLength(20);
    // 正解・解説が本当に入っている（結果画面でそのまま表示できる）
    expect(r.keys[0].aim).toBeTruthy();
    expect(r.result.questions).toHaveLength(20);
  });

  it("以前の有料セット（模擬試験 第2回）の受験も full", async () => {
    await loginAs(member);
    const r = await review(second.attemptId);
    expect(r.level).toBe("full");
    if (r.level !== "full") return;
    expect(r.result.correctCount).toBe(0);
  });

  it("getMyStats：履歴は新しい順、得点の推移・分野別・難易度別・間違えた問題が入る。解説は含まれない", async () => {
    await loginAs(member);
    const s = await myStats();
    // 有料プランをやめたので、有料会員かどうか（premium）はもう返さない
    expect(s).not.toHaveProperty("premium");

    // 履歴：今回の3回が入っていて、新しい順（提出日時の降順）
    const ids = s.attempts.map((a) => a.attemptId);
    expect(ids.indexOf(practice.attemptId)).toBeLessThan(ids.indexOf(second.attemptId));
    expect(ids.indexOf(second.attemptId)).toBeLessThan(ids.indexOf(first.attemptId));
    expect(ids.indexOf(first.attemptId)).toBeGreaterThanOrEqual(0);
    const times = s.attempts.map((a) => a.submittedAt);
    expect(times).toEqual([...times].sort().reverse());
    // 練習は得点なし（null）、模擬試験は得点あり
    expect(s.attempts.find((a) => a.attemptId === practice.attemptId)?.score).toBeNull();
    expect(s.attempts.find((a) => a.attemptId === practice.attemptId)?.mode).toBe("practice");
    expect(s.attempts.find((a) => a.attemptId === second.attemptId)?.score).toBe(second.score);

    // 得点の推移：模擬試験だけ・古い順。得点は提出したときの得点と同じ
    const trend = s.mockTrend.map((t) => t.attemptId);
    expect(trend).toContain(first.attemptId);
    expect(trend).toContain(second.attemptId);
    expect(trend).not.toContain(practice.attemptId);
    expect(trend.indexOf(first.attemptId)).toBeLessThan(trend.indexOf(second.attemptId));
    expect(s.mockTrend.find((t) => t.attemptId === first.attemptId)?.score).toBe(first.score);
    expect(s.mockTrend.find((t) => t.attemptId === second.attemptId)?.score).toBe(second.score);
    const trendTimes = s.mockTrend.map((t) => t.submittedAt);
    expect(trendTimes).toEqual([...trendTimes].sort());

    // 分野別・難易度別の正答率：入っていて、苦手な順（正答率の低い順）
    expect(s.bySubCategory.length).toBeGreaterThan(0);
    expect(s.byDifficulty.length).toBeGreaterThan(0);
    for (const list of [s.bySubCategory, s.byDifficulty]) {
      const rates = list.map((x) => x.rate);
      expect(rates).toEqual([...rates].sort((a, b) => a - b));
    }

    // 間違えた問題：2回目で全部まちがえたので、その20問が入る（克服していないもの）
    const wrongIds = new Set(s.wrong.map((w) => w.questionId));
    for (const id of questionIdsOf(SECOND_SET)) expect(wrongIds.has(id)).toBe(true);
    expect(s.wrong.find((w) => w.questionId === questionIdsOf(SECOND_SET)[0])?.overcome).toBe(false);

    // 解いた問題の数（のべ）：今回だけで 20＋20＋5 問
    expect(s.answeredCount).toBeGreaterThanOrEqual(45);

    // 正解・解説（QuestionKey）の中身が混ざっていない
    expect(JSON.stringify(s)).not.toMatch(KEY_FIELDS);
  });
});

// ---------------------------------------------------------------
// getMyStats の「1問ずつの記録」（single。2026-11-30 docs/spec/10-multi-exam.md 9-17）
// ---------------------------------------------------------------

/** submitSingle を呼ぶ（エラーなら例外）。正誤だけを返す */
async function submitOne(questionId: string, chosen: string): Promise<boolean> {
  const res = unwrap(await client.mutations.submitSingle({ questionId, chosen }));
  return res.correct as boolean;
}

describe("getMyStats：1問ずつの記録（single）", () => {
  // 1問ずつで解く問題。練習 第1回の2問め（同じテストの中の受験とは関係なく、1問ずつで解いた記録だけを数えるか確かめる）
  const Q = () => questionIdsOf(PRACTICE_SET)[1];

  it("1問ずつで間違えると、のべの数と間違えた問題の一覧に入り、あとで正解すると一覧から消える。受験の記録は数えない", async () => {
    await loginAs(member);
    const before = (await myStats()).single;
    expect(before.poolTotal).toBeGreaterThan(0);

    // 1問ずつで、わざと間違える → のべ +1、正解の数は同じ、一覧のいちばん上（最後に解いたのが新しい順）
    expect(await submitOne(Q(), wrongAnswerOf(Q()))).toBe(false);
    const wrongOnce = (await myStats()).single;
    expect(wrongOnce.answered).toBe(before.answered + 1);
    expect(wrongOnce.correct).toBe(before.correct);
    expect(wrongOnce.wrong[0].questionId).toBe(Q());
    expect(wrongOnce.wrong[0]).toHaveProperty("theme");
    expect(wrongOnce.solvedCount).toBeLessThanOrEqual(wrongOnce.poolTotal);

    // 練習（受験）で解いても、1問ずつの記録の数は変わらない（受験の記録は数えない）
    await solve(PRACTICE_SET, Array(5).fill(null), null);
    expect((await myStats()).single.answered).toBe(wrongOnce.answered);

    // 正解する → のべ +1・正解 +1、一覧から消える
    expect(await submitOne(Q(), answerOf(Q()))).toBe(true);
    const fixed = (await myStats()).single;
    expect(fixed.answered).toBe(wrongOnce.answered + 1);
    expect(fixed.correct).toBe(wrongOnce.correct + 1);
    expect(fixed.wrong.map((w) => w.questionId)).not.toContain(Q());
    expect(fixed.rate).toBe(Math.round((fixed.correct / fixed.answered) * 100));

    // 正解・解説（QuestionKey）の中身が混ざっていない
    expect(JSON.stringify(fixed)).not.toMatch(KEY_FIELDS);
  });

  it("本人の分だけ：ほかの人が1問ずつで解いても、自分の記録の数は変わらない", async () => {
    await loginAs(other);
    const before = (await myStats()).single;
    await loginAs(member);
    await submitOne(Q(), wrongAnswerOf(Q()));
    await loginAs(other);
    const after = (await myStats()).single;
    expect(after.answered).toBe(before.answered);
    expect(after.wrong).toEqual(before.wrong);
  });

  it("ゲスト（identityPool）は getMyStats を呼べない", async () => {
    await signOut();
    const res = await client.queries.getMyStats({ authMode: "identityPool" });
    expect(res.errors?.length ?? 0).toBeGreaterThan(0);
    expect(res.data ?? null).toBeNull();
  });
});

// ---------------------------------------------------------------
// updateMySettings（受験日の保存）
// ---------------------------------------------------------------

describe("updateMySettings（受験日の保存）", () => {
  /** 日本の今日から days 日後の日付 */
  const fromToday = (days: number) => addDays(jstDate(new Date()), days);

  it("正しい日付は保存され、本人の UserSettings（id は sub）で読める", async () => {
    await loginAs(member);
    const date = fromToday(30);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: date }));
    expect(res.examDate).toBe(date);

    const settings = await client.models.UserSettings.get({ id: member.sub });
    expect(settings.data?.examDate).toBe(date);
  });

  it("他人の UserSettings は読めない", async () => {
    await loginAs(other);
    const settings = await client.models.UserSettings.get({ id: member.sub });
    expect(settings.data ?? null).toBeNull();
  });

  it("形の誤り・存在しない日付・過去の日付・2年より先は断られ、保存済みの値は変わらない", async () => {
    await loginAs(member);
    const before = (await client.models.UserSettings.get({ id: member.sub })).data?.examDate;
    expect(before).toBeTruthy();

    const call = (examDate: string) => client.mutations.updateMySettings({ examDate }).then(unwrap);
    await expect(call("2027/04/18")).rejects.toThrow(/形が正しくありません/);
    await expect(call("2027-02-30")).rejects.toThrow(/存在しない日付/);
    await expect(call(fromToday(-1))).rejects.toThrow(/今日より前/);
    await expect(call(fromToday(731))).rejects.toThrow(/2年以内/);

    const after = (await client.models.UserSettings.get({ id: member.sub })).data?.examDate;
    expect(after).toBe(before);
  });

  it("null を送ると、受験日を削除できる", async () => {
    await loginAs(member);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: null }));
    expect(res.examDate).toBeNull();
    const settings = await client.models.UserSettings.get({ id: member.sub });
    expect(settings.data?.examDate ?? null).toBeNull();
  });

  it("ゲスト（identityPool）は呼べない", async () => {
    await signOut();
    await expect(
      client.mutations.updateMySettings({ examDate: fromToday(30) }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toBeTruthy();
  });

  // UserSettings を書けるのは Lambda だけ。クライアント向けの書き込みの GraphQL 操作そのものを作っていない
  for (const [name, query] of [
    ["createUserSettings", `mutation { createUserSettings(input: {id: "x", userId: "x", examDate: "2027-04-18"}) { id } }`],
    ["updateUserSettings", `mutation { updateUserSettings(input: {id: "x", examDate: "2027-04-18"}) { id } }`],
    ["deleteUserSettings", `mutation { deleteUserSettings(input: {id: "x"}) { id } }`],
  ]) {
    it(`クライアントから直接書き込む API はない：${name}`, async () => {
      await loginAs(member);
      await expect(client.graphql({ query })).rejects.toBeTruthy();
    });
  }
});

// ---------------------------------------------------------------
// updateFontScale（文字の大きさの保存。M5）
// ---------------------------------------------------------------

describe("updateFontScale（文字の大きさの保存）", () => {
  const fromToday = (days: number) => addDays(jstDate(new Date()), days);

  /** 本人の UserSettings を直接読む（Lambda の返り値だけでなく、本当に保存されたかを確かめるため） */
  async function stored() {
    const res = await client.models.UserSettings.get({ id: member.sub });
    return { examDate: res.data?.examDate ?? null, fontScale: res.data?.fontScale ?? null };
  }

  it("fontScale を保存して読める（返り値は保存後の設定）", async () => {
    await loginAs(member);
    const res = unwrap(await client.mutations.updateFontScale({ fontScale: 120 }));
    expect(res.fontScale).toBe(120);
    expect((await stored()).fontScale).toBe(120);
  });

  it("範囲の外・10刻みでない値（75・155・85）は断られ、保存済みの値は変わらない", async () => {
    await loginAs(member);
    for (const bad of [75, 155, 85]) {
      await expect(client.mutations.updateFontScale({ fontScale: bad }).then(unwrap)).rejects.toThrow(
        /80〜150 の 10 刻み/,
      );
    }
    expect((await stored()).fontScale).toBe(120);
  });

  it("fontScale だけを保存しても、examDate は消えない", async () => {
    await loginAs(member);
    const date = fromToday(45);
    unwrap(await client.mutations.updateMySettings({ examDate: date }));

    const res = unwrap(await client.mutations.updateFontScale({ fontScale: 140 }));
    // 返り値にも、送らなかった examDate の今の値が入っている
    expect(res).toEqual({ examDate: date, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: date, fontScale: 140 });
  });

  it("examDate だけを保存しても、fontScale は消えない", async () => {
    await loginAs(member);
    const date = fromToday(60);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: date }));
    expect(res).toEqual({ examDate: date, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: date, fontScale: 140 });
  });

  it("examDate に null を送ると受験日だけが消え、fontScale は残る", async () => {
    await loginAs(member);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: null }));
    expect(res).toEqual({ examDate: null, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: null, fontScale: 140 });
  });

  it("fontScale に null を送ると文字の大きさだけが消え、examDate は残る", async () => {
    await loginAs(member);
    const date = fromToday(30);
    unwrap(await client.mutations.updateMySettings({ examDate: date }));
    const res = unwrap(await client.mutations.updateFontScale({ fontScale: null }));
    expect(res).toEqual({ examDate: date, fontScale: null });
    expect(await stored()).toEqual({ examDate: date, fontScale: null });
  });
});
