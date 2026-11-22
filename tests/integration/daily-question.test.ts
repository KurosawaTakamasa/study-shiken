/*
  ================================================================
  今日のおすすめ問題（M11）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 6章・02-data-model.md 2-4 を、本物の Lambda（getDailyQuestion・submitDailyQuestion）と
  DynamoDB で確かめます。選び方の細かい場合分けは shared/daily-question.test.ts（単体テスト）で確かめているので、
  ここでは「DB の材料をまちがいなく読めているか」と「断るべき呼び方を断るか」を中心に確かめます。

    1. ゲスト：範囲（模擬試験 第1〜3回）の今日の問題が出る。本文に正解・解説が入っていない
    2. ゲストの採点：今日の問題なら正解・解説が返る。範囲の外の問題（第4回）・範囲の別の日の問題は断る
    3. ログインした人で、昨日までの記録が10問以上：苦手な分野から出る。今日解いても同じ問題のまま、今日の正誤が付く
    4. ほかの人の記録は使われない（記録のない別の利用者には、範囲の問題が出る）

  記録は、管理者の権限で AnswerHistory に「昨日解いた」行を直接書いて作ります（テストのために1日待てないため）。
  範囲と「今日の問題」は、content/sets/sets.json と shared/daily-question.ts から、テストの側でも求めて比べます
  （sandbox のセットは npm run seed で同じファイルから入れているため）。
*/

import fs from "node:fs";
import path from "node:path";

import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import {
  DAILY_MIN_HISTORY,
  DAILY_NOT_ACCEPTED_MESSAGE,
  dailyPool,
  dailyPoolSetIds,
  pickPoolQuestion,
} from "../../shared/daily-question";
import { addDays, jstDate } from "../../shared/date";

import { adminDdb, clearAnswerHistory, ensureTestUser, sandboxTables, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

/** API の結果から、データを取り出す。エラーなら、Lambda が付けたメッセージで例外にする */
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

// ---------------------------------------------------------------
// 問題とセットのファイル（sandbox に入れたものと同じ）
// ---------------------------------------------------------------

type SetFile = { id: string; questionIds: string[] };
const SETS: SetFile[] = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8")).sets;

/** 問題ID → 細かい分野（content/questions/body の reviewed・published の問題） */
const SUB_OF = new Map<string, string>(
  fs
    .readdirSync(path.join("content", "questions", "body"))
    .filter((n) => n.endsWith(".json"))
    .map((n) => JSON.parse(fs.readFileSync(path.join("content", "questions", "body", n), "utf8")))
    .map((q: { id: string; subCategory: string }) => [q.id, q.subCategory]),
);

const POOL = dailyPool(dailyPoolSetIds().map((id) => SETS.find((s) => s.id === id)!));
const today = () => jstDate(new Date());

/** 範囲の外（ゲストが解けない第4回）の問題 */
const OUTSIDE_POOL = SETS.find((s) => s.id === "mock-04")!.questionIds.find((id) => !POOL.includes(id))!;

// ---------------------------------------------------------------
// 解答の記録を直接書く・消す（管理者の権限）
// ---------------------------------------------------------------

/** 「昨日解いた」記録を書く */
async function putYesterdayHistory(sub: string, rows: { questionId: string; correct: boolean }[]) {
  const { ddb } = adminDdb();
  const table = sandboxTables(["AnswerHistory"]).AnswerHistory;
  // 日本の昨日の正午（UTC の 3 時）。どの時刻にテストを動かしても「昨日」になる
  const answeredAt = `${addDays(today(), -1)}T03:00:00.000Z`;
  const now = new Date().toISOString();
  const items = rows.map((r, i) => ({
    id: `daily-test-${sub}-${i}`,
    userId: sub,
    questionId: r.questionId,
    mode: "single",
    chosen: "ア",
    correct: r.correct,
    answeredAt,
    overcome: false,
    createdAt: now,
    updatedAt: now,
    __typename: "AnswerHistory",
  }));
  for (let i = 0; i < items.length; i += 25) {
    await ddb.send(
      new BatchWriteCommand({ RequestItems: { [table]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) } }),
    );
  }
}

let weakUser: TestUser; // 昨日までに解いた記録がある人（苦手分野は「再帰」になるように作る）
let newUser: TestUser; //  記録のない人

beforeAll(async () => {
  [weakUser, newUser] = await Promise.all([ensureTestUser("daily-weak"), ensureTestUser("daily-new")]);
  await Promise.all([clearAnswerHistory(weakUser.sub), clearAnswerHistory(newUser.sub)]);

  // 配列の問題を10問正解、再帰の問題を2問まちがえた記録 → 苦手分野は再帰（正答率 0）
  const arrays = [...SUB_OF].filter(([, s]) => s === "array").slice(0, DAILY_MIN_HISTORY).map(([id]) => id);
  const recursions = [...SUB_OF].filter(([, s]) => s === "recursion").slice(0, 2).map(([id]) => id);
  expect(arrays).toHaveLength(DAILY_MIN_HISTORY);
  await putYesterdayHistory(weakUser.sub, [
    ...arrays.map((questionId) => ({ questionId, correct: true })),
    ...recursions.map((questionId) => ({ questionId, correct: false })),
  ]);
}, 60_000);

describe("1. ゲスト", () => {
  it("範囲の今日の問題が出る。本文に正解・解説が入っていない", async () => {
    await signOut();
    const res = unwrap(await client.queries.getDailyQuestion({ authMode: "identityPool" }));
    expect(res.date).toBe(today());
    expect(res.reason).toBe("daily");
    expect(res.todayResult).toBeNull();
    const question = res.question as Record<string, unknown>;
    expect(question.id).toBe(pickPoolQuestion(POOL, today()));
    // 正解・解説の項目（QuestionKey にだけあるもの）が、どこにも入っていない
    const text = JSON.stringify(res);
    for (const word of ['"answer"', '"aim"', '"expl"', '"choiceNotes"', '"traceTable"']) expect(text).not.toContain(word);
  });
});

describe("2. ゲストの採点（submitDailyQuestion）", () => {
  it("今日の問題なら、正誤と正解・解説が返る", async () => {
    await signOut();
    const questionId = pickPoolQuestion(POOL, today())!;
    const res = unwrap(
      await client.mutations.submitDailyQuestion({ questionId, chosen: "ア" }, { authMode: "identityPool" }),
    );
    expect(res.questionId).toBe(questionId);
    expect(typeof res.correct).toBe("boolean");
    expect((res.key as Record<string, unknown>).aim).toBeTruthy();
    expect(res.overcame).toBe(false);
  });

  it("範囲の外の問題（ゲストが解けない第4回）は断り、正解を返さない", async () => {
    await signOut();
    await expect(
      client.mutations
        .submitDailyQuestion({ questionId: OUTSIDE_POOL, chosen: "ア" }, { authMode: "identityPool" })
        .then(unwrap),
    ).rejects.toThrow(DAILY_NOT_ACCEPTED_MESSAGE);
  });

  it("範囲の問題でも、今日・昨日のおすすめでない問題は断る", async () => {
    await signOut();
    const accepted = new Set([pickPoolQuestion(POOL, today()), pickPoolQuestion(POOL, addDays(today(), -1))]);
    const other = POOL.find((id) => !accepted.has(id))!;
    await expect(
      client.mutations.submitDailyQuestion({ questionId: other, chosen: "ア" }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow(DAILY_NOT_ACCEPTED_MESSAGE);
  });

  it("選択肢の範囲の外の答えは断る", async () => {
    await signOut();
    const questionId = pickPoolQuestion(POOL, today())!;
    await expect(
      client.mutations.submitDailyQuestion({ questionId, chosen: "コ" }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow();
  });
});

describe("3. ログインした人（昨日までの記録が10問以上）", () => {
  it("苦手な分野（再帰）の、まだ正解していない問題が出る", async () => {
    await loginAs(weakUser);
    const res = unwrap(await client.queries.getDailyQuestion({ authMode: "userPool" }));
    expect(res.reason).toBe("weak");
    expect(res.subCategory).toBe("recursion");
    expect((res.question as Record<string, unknown>).subCategory).toBe("recursion");
    expect(res.todayResult).toBeNull();
  });

  it("今日その問題を解いても、おすすめは同じ問題のまま、今日の正誤が付く", async () => {
    await loginAs(weakUser);
    const before = unwrap(await client.queries.getDailyQuestion({ authMode: "userPool" }));
    const questionId = (before.question as Record<string, unknown>).id as string;
    const graded = unwrap(await client.mutations.submitSingle({ questionId, chosen: "ア" }, { authMode: "userPool" }));

    const after = unwrap(await client.queries.getDailyQuestion({ authMode: "userPool" }));
    expect((after.question as Record<string, unknown>).id).toBe(questionId);
    expect(after.todayResult).toEqual({ correct: graded.correct });
  });
});

describe("4. ほかの人の記録は使われない", () => {
  it("記録のない人には、範囲の今日の問題が出る（ゲストと同じ）", async () => {
    await loginAs(newUser);
    const res = unwrap(await client.queries.getDailyQuestion({ authMode: "userPool" }));
    expect(res.reason).toBe("daily");
    expect((res.question as Record<string, unknown>).id).toBe(pickPoolQuestion(POOL, today()));
    await signOut();
  });
});
