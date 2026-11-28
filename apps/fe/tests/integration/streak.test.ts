/*
  ================================================================
  連続学習日数（M11）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 6章を、本物の Lambda（submitSingle）と DynamoDB（UserStats）で確かめます。
  計算の細かい場合分けは shared/streak.test.ts（単体テスト）で確かめているので、ここでは
  「解答を保存すると UserStats が書き換わるか」「読めるのは本人だけか」を中心に確かめます。

    1. 初めて解くと 1 日。同じ日にもう一度解いても 1 日のまま
    2. 最後に解いたのが昨日なら +1、2日以上前なら 1 日から数え直す（最長記録は残る）
    3. 誤り報告の制限の値（同じ UserStats にある）を消さない
    4. 本人は読める。ほかの人・ゲストは読めない（書けるのは Lambda だけ。下の説明）

  「昨日解いた」状態は、管理者の権限で UserStats を直接書いて作ります（テストのために1日待てないため）。
  テスト用の利用者は、ほかのテストと混ざらないように、このテスト専用の名前で作ります。
*/

import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { addDays, jstDate } from "../../shared/date";

import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const QUESTION = "alg-0001"; // 解く問題（プールにある問題。正解かどうかは関係ない）

/** UserStats のテーブルの名前 */
function userStatsTable(): string {
  return sandboxTables(["UserStats"]).UserStats;
}

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut();
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/** ログイン中の利用者で、1問ずつモードの問題を1問解く */
async function solveOne() {
  const res = await client.mutations.submitSingle({ questionId: QUESTION, chosen: "ア" }, { authMode: "userPool" });
  if (res.errors?.length) throw new Error(res.errors[0].message);
}

/** 管理者の権限で、UserStats を直接読む */
async function readStats(sub: string): Promise<Record<string, unknown> | undefined> {
  const { ddb } = adminDdb();
  const res = await ddb.send(new GetCommand({ TableName: userStatsTable(), Key: { id: sub }, ConsistentRead: true }));
  return res.Item;
}

/** 管理者の権限で、UserStats を指定した値にする（「昨日解いた」状態を作るため） */
async function putStats(sub: string, values: Record<string, unknown>) {
  const { ddb } = adminDdb();
  const now = new Date().toISOString();
  await ddb.send(
    new PutCommand({
      TableName: userStatsTable(),
      Item: { id: sub, userId: sub, createdAt: now, updatedAt: now, __typename: "UserStats", ...values },
    }),
  );
}

/** UserStats を消して、まだ一度も解いていない状態にする */
async function resetStats(sub: string) {
  const { ddb } = adminDdb();
  await ddb.send(new DeleteCommand({ TableName: userStatsTable(), Key: { id: sub } }));
}

let member: TestUser; // 問題を解く人
let other: TestUser; //  別の利用者（他人の記録を読めないことの確認）

beforeAll(async () => {
  [member, other] = await Promise.all([ensureTestUser("streak-member"), ensureTestUser("streak-other")]);
  await resetStats(member.sub);
}, 60_000);

describe("1. 初めて解いたとき・同じ日に2回", () => {
  it("初めて解くと 1 日、同じ日にもう一度解いても 1 日のまま", async () => {
    const today = jstDate(new Date());
    await loginAs(member);
    await solveOne();
    expect(await readStats(member.sub)).toMatchObject({ currentStreak: 1, longestStreak: 1, lastStudyDate: today });
    await solveOne();
    expect(await readStats(member.sub)).toMatchObject({ currentStreak: 1, longestStreak: 1, lastStudyDate: today });
  });
});

describe("2. 続いたとき・途切れたとき", () => {
  it("最後に解いたのが昨日なら +1 になり、最長記録も更新される", async () => {
    const today = jstDate(new Date());
    await putStats(member.sub, { currentStreak: 5, longestStreak: 5, lastStudyDate: addDays(today, -1) });
    await loginAs(member);
    await solveOne();
    expect(await readStats(member.sub)).toMatchObject({ currentStreak: 6, longestStreak: 6, lastStudyDate: today });
  });

  it("2日以上前なら 1 日から数え直し、最長記録は残る", async () => {
    const today = jstDate(new Date());
    await putStats(member.sub, { currentStreak: 5, longestStreak: 8, lastStudyDate: addDays(today, -2) });
    await loginAs(member);
    await solveOne();
    expect(await readStats(member.sub)).toMatchObject({ currentStreak: 1, longestStreak: 8, lastStudyDate: today });
  });
});

describe("3. 同じ UserStats にあるほかの値", () => {
  it("誤り報告の制限の値（reportDay・reportCount）は消さない", async () => {
    const today = jstDate(new Date());
    await putStats(member.sub, { reportDay: today, reportCount: 3 }); // 報告はしたが、まだ解いていない人
    await loginAs(member);
    await solveOne();
    expect(await readStats(member.sub)).toMatchObject({
      currentStreak: 1,
      lastStudyDate: today,
      reportDay: today,
      reportCount: 3,
    });
  });
});

describe("4. だれが読めるか", () => {
  it("本人は読める", async () => {
    await loginAs(member);
    const res = await client.models.UserStats.get({ id: member.sub }, { authMode: "userPool" });
    expect(res.data?.currentStreak).toBe(1);
  });

  it("ほかの人は読めない", async () => {
    await loginAs(other);
    const res = await client.models.UserStats.get({ id: member.sub }, { authMode: "userPool" });
    expect(res.data).toBeNull();
  });

  it("ゲストは読めない", async () => {
    await signOut();
    const res = await client.models.UserStats.get({ id: member.sub }, { authMode: "identityPool" });
    expect(res.data ?? null).toBeNull();
  });


  /*
    「本人でも書けない」は、ここではテストしません。UserStats は data/resource.ts で
    disableOperations（作る・書き換える・消すの API を作らない設定）にしてあり、
    画面から呼ぶための update という関数そのものが存在しない（型の段階でエラーになる）ためです。
  */
});
