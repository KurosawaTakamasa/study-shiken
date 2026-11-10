/*
  ================================================================
  マイページ（M9）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 4-2・4-3 と、amplify/data/resource.ts の getReview・getMyStats・updateMySettings を確かめます。

    1. getReview（過去の受験の見直し）
       - 他人の受験は「見つかりません」（中身は返らない）
       - 無料会員：直近1回が無料セットなら full（正解・解説あり）
                   直近1回が有料セット（有料会員のときに解いて、あとで権利が切れた）なら summary（解説なし）
                   それより前の受験は「有料会員になると…」で断られる
       - 有料会員：前の受験も full
    2. getMyStats（マイページの成績）
       - 無料会員：premium false・直近1回だけ・ほかは空
       - 有料会員：履歴が新しい順、模擬試験の得点の推移、分野別・難易度別の正答率、間違えた問題が入る
       - どちらも、正解・解説（QuestionKey）の中身は含まれない
    3. updateMySettings（受験日の保存）
       - 正しい日付は保存され、本人の UserSettings で読める（他人からは読めない）
       - 形の誤り・過去の日付は断られる。null で削除できる。ゲストは呼べない
       - クライアントから UserSettings を直接作る・書き換える API はない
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

import { ensureTestUser, setPremium, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const FREE_SET = "mock-01"; //       無料セット（模擬試験 第1回。20問）
const PAID_SET = "mock-02"; //       有料セット（模擬試験 第2回）
const PRACTICE_SET = "practice-01"; // 無料の練習（5問。得点なし）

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

let free: TestUser; //    無料会員
let premium: TestUser; // 有料会員
let other: TestUser; //   別の利用者（有料会員）

beforeAll(async () => {
  [free, premium, other] = await Promise.all([
    ensureTestUser("mypage-free"),
    ensureTestUser("mypage-premium"),
    ensureTestUser("mypage-other"),
  ]);
  await Promise.all([setPremium(free.sub, false), setPremium(premium.sub, true), setPremium(other.sub, true)]);
}, 60_000);

// ---------------------------------------------------------------
// getReview（過去の受験の見直し）
// ---------------------------------------------------------------

describe("getReview：他人の受験", () => {
  it("他人の受験IDを指定しても「見つかりません」で、中身は返らない", async () => {
    await loginAs(premium);
    const { attemptId } = await solve(FREE_SET, Array(20).fill("ア"));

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

describe("getReview と getMyStats：無料会員", () => {
  let older: string; //  無料セットの受験（あとで「それより前」になる）
  let latest: string; // 有料セットの受験（有料会員のときに解き、そのあと権利が切れた）

  it("直近1回が無料セットなら full（正解・解説あり）", async () => {
    await loginAs(free);
    older = (await solve(FREE_SET, Array(20).fill("ア"))).attemptId;

    const r = await review(older);
    expect(r.level).toBe("full");
    if (r.level !== "full") return;
    expect(r.attemptId).toBe(older);
    expect(r.setId).toBe(FREE_SET);
    expect(r.bodies).toHaveLength(20);
    expect(r.keys).toHaveLength(20);
    // 正解・解説が本当に入っている（結果画面でそのまま表示できる）
    expect(r.keys[0].aim).toBeTruthy();
    expect(r.result.questions).toHaveLength(20);
  });

  it("直近1回が有料セット（解いたあとで権利が切れた）なら summary で、解説は含まれない", async () => {
    // 有料会員のときに有料セットを解く
    await setPremium(free.sub, true);
    await loginAs(free);
    latest = (await solve(PAID_SET, Array(20).fill("ア"))).attemptId;
    // 権利が切れて、無料会員に戻る
    await setPremium(free.sub, false);

    const r = await review(latest);
    expect(r.level).toBe("summary");
    if (r.level !== "summary") return;
    expect(r.attempt.attemptId).toBe(latest);
    expect(r.attempt.setId).toBe(PAID_SET);
    expect(r.questions).toHaveLength(20);
    // 解約したあとに、有料セットの解説を見られる抜け道を作らない
    expect(JSON.stringify(r)).not.toMatch(KEY_FIELDS);
    expect(r).not.toHaveProperty("keys");
    expect(r).not.toHaveProperty("bodies");
  });

  it("直近1回より前の受験は「有料会員になると」で断られる（無料セットでも）", async () => {
    await loginAs(free);
    await expect(review(older)).rejects.toThrow(/有料会員になると/);
  });

  it("getMyStats：premium false・直近1回の受験だけ・ほかは空。解説は含まれない", async () => {
    await loginAs(free);
    const s = await myStats();
    expect(s.premium).toBe(false);
    expect(s.attempts).toHaveLength(1);
    expect(s.attempts[0].attemptId).toBe(latest);
    expect(s.mockTrend).toEqual([]);
    expect(s.bySubCategory).toEqual([]);
    expect(s.byDifficulty).toEqual([]);
    expect(s.wrong).toEqual([]);
    expect(s.answeredCount).toBe(0);
    expect(JSON.stringify(s)).not.toMatch(KEY_FIELDS);
  });
});

describe("getReview と getMyStats：有料会員", () => {
  let first: { attemptId: string; score: number | null; submittedAt: string }; //  全部「ア」
  let second: { attemptId: string; score: number | null; submittedAt: string }; // 全部まちがえる
  let practice: { attemptId: string; score: number | null; submittedAt: string }; // 練習（得点なし）

  beforeAll(async () => {
    await loginAs(premium);
    first = await solve(FREE_SET, Array(20).fill("ア"));
    // 2回目は、全部わざとまちがえる（間違えた問題の一覧に、必ず出るように）
    second = await solve(PAID_SET, questionIdsOf(PAID_SET).map(wrongAnswerOf));
    practice = await solve(PRACTICE_SET, Array(5).fill("ア"), null);
  }, 120_000);

  it("前の受験（直近でない・有料セットでない）も full", async () => {
    await loginAs(premium);
    const r = await review(first.attemptId);
    expect(r.level).toBe("full");
    if (r.level !== "full") return;
    expect(r.keys).toHaveLength(20);
    expect(r.keys[0].aim).toBeTruthy();
  });

  it("有料セットの受験も full", async () => {
    await loginAs(premium);
    const r = await review(second.attemptId);
    expect(r.level).toBe("full");
    if (r.level !== "full") return;
    expect(r.result.correctCount).toBe(0);
  });

  it("getMyStats：履歴は新しい順、得点の推移・分野別・難易度別・間違えた問題が入る。解説は含まれない", async () => {
    await loginAs(premium);
    const s = await myStats();
    expect(s.premium).toBe(true);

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
    for (const id of questionIdsOf(PAID_SET)) expect(wrongIds.has(id)).toBe(true);
    expect(s.wrong.find((w) => w.questionId === questionIdsOf(PAID_SET)[0])?.overcome).toBe(false);

    // 解いた問題の数（のべ）：今回だけで 20＋20＋5 問
    expect(s.answeredCount).toBeGreaterThanOrEqual(45);

    // 正解・解説（QuestionKey）の中身が混ざっていない
    expect(JSON.stringify(s)).not.toMatch(KEY_FIELDS);
  });
});

// ---------------------------------------------------------------
// updateMySettings（受験日の保存）
// ---------------------------------------------------------------

describe("updateMySettings（受験日の保存）", () => {
  /** 日本の今日から days 日後の日付 */
  const fromToday = (days: number) => addDays(jstDate(new Date()), days);

  it("正しい日付は保存され、本人の UserSettings（id は sub）で読める", async () => {
    await loginAs(free);
    const date = fromToday(30);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: date }));
    expect(res.examDate).toBe(date);

    const settings = await client.models.UserSettings.get({ id: free.sub });
    expect(settings.data?.examDate).toBe(date);
  });

  it("他人の UserSettings は読めない", async () => {
    await loginAs(other);
    const settings = await client.models.UserSettings.get({ id: free.sub });
    expect(settings.data ?? null).toBeNull();
  });

  it("形の誤り・存在しない日付・過去の日付・2年より先は断られ、保存済みの値は変わらない", async () => {
    await loginAs(free);
    const before = (await client.models.UserSettings.get({ id: free.sub })).data?.examDate;
    expect(before).toBeTruthy();

    const call = (examDate: string) => client.mutations.updateMySettings({ examDate }).then(unwrap);
    await expect(call("2027/04/18")).rejects.toThrow(/形が正しくありません/);
    await expect(call("2027-02-30")).rejects.toThrow(/存在しない日付/);
    await expect(call(fromToday(-1))).rejects.toThrow(/今日より前/);
    await expect(call(fromToday(731))).rejects.toThrow(/2年以内/);

    const after = (await client.models.UserSettings.get({ id: free.sub })).data?.examDate;
    expect(after).toBe(before);
  });

  it("null を送ると、受験日を削除できる", async () => {
    await loginAs(free);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: null }));
    expect(res.examDate).toBeNull();
    const settings = await client.models.UserSettings.get({ id: free.sub });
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
      await loginAs(free);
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
    const res = await client.models.UserSettings.get({ id: free.sub });
    return { examDate: res.data?.examDate ?? null, fontScale: res.data?.fontScale ?? null };
  }

  it("fontScale を保存して読める（返り値は保存後の設定）", async () => {
    await loginAs(free);
    const res = unwrap(await client.mutations.updateFontScale({ fontScale: 120 }));
    expect(res.fontScale).toBe(120);
    expect((await stored()).fontScale).toBe(120);
  });

  it("範囲の外・10刻みでない値（75・155・85）は断られ、保存済みの値は変わらない", async () => {
    await loginAs(free);
    for (const bad of [75, 155, 85]) {
      await expect(client.mutations.updateFontScale({ fontScale: bad }).then(unwrap)).rejects.toThrow(
        /80〜150 の 10 刻み/,
      );
    }
    expect((await stored()).fontScale).toBe(120);
  });

  it("fontScale だけを保存しても、examDate は消えない", async () => {
    await loginAs(free);
    const date = fromToday(45);
    unwrap(await client.mutations.updateMySettings({ examDate: date }));

    const res = unwrap(await client.mutations.updateFontScale({ fontScale: 140 }));
    // 返り値にも、送らなかった examDate の今の値が入っている
    expect(res).toEqual({ examDate: date, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: date, fontScale: 140 });
  });

  it("examDate だけを保存しても、fontScale は消えない", async () => {
    await loginAs(free);
    const date = fromToday(60);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: date }));
    expect(res).toEqual({ examDate: date, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: date, fontScale: 140 });
  });

  it("examDate に null を送ると受験日だけが消え、fontScale は残る", async () => {
    await loginAs(free);
    const res = unwrap(await client.mutations.updateMySettings({ examDate: null }));
    expect(res).toEqual({ examDate: null, fontScale: 140 });
    expect(await stored()).toEqual({ examDate: null, fontScale: 140 });
  });

  it("fontScale に null を送ると文字の大きさだけが消え、examDate は残る", async () => {
    await loginAs(free);
    const date = fromToday(30);
    unwrap(await client.mutations.updateMySettings({ examDate: date }));
    const res = unwrap(await client.mutations.updateFontScale({ fontScale: null }));
    expect(res).toEqual({ examDate: date, fontScale: null });
    expect(await stored()).toEqual({ examDate: date, fontScale: null });
  });
});
