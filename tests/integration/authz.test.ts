/*
  ================================================================
  認可のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/08-roadmap.md の M2 の完了条件と、02-data-model.md 2-4 の「テスト必須」を確かめます。

    1. 他人の Attempt・ExamSession を読めない
    2. クライアントから Question・QuestionKey を直接読めない
    3. 権利のない利用者（ゲスト・無料会員）が、有料セットの本文・解説を取れない
    4. 締め切り（deadline＋猶予）を過ぎて送られた解答は採点に使われず、保存済みの解答で採点される
    5. 2回目の提出は拒否される

  画面と同じ Amplify のライブラリで API を呼び、AppSync・Lambda の認可が本当に効いているかを見ます。
  （単体テスト〈npm run test〉とは別に実行します。AWS への通信があり、時間がかかるため）
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import { readAmplifyOutputs } from "../../scripts/lib/amplify-outputs";
import outputs from "../../amplify_outputs.json";

import { adminDdb, ensureTestUser, setPremium, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const FREE_SET = "full-01"; // 無料セット（20問）
const PAID_SET = "full-02"; // 有料セット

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

let free: TestUser; //    無料会員 A
let premium: TestUser; // 有料会員 P
let other: TestUser; //   別の利用者 B（有料会員）

beforeAll(async () => {
  [free, premium, other] = await Promise.all([ensureTestUser("a"), ensureTestUser("p"), ensureTestUser("b")]);
  await Promise.all([setPremium(free.sub, false), setPremium(premium.sub, true), setPremium(other.sub, true)]);
}, 60_000);

describe("ゲスト", () => {
  it("無料セットは読める", async () => {
    await signOut();
    const set = unwrap(await client.queries.getSet({ setId: FREE_SET }, { authMode: "identityPool" }));
    expect((set.bodies as unknown[]).length).toBe(20);
  });

  it("有料セットの本文は取れない", async () => {
    await signOut();
    await expect(
      client.queries.getSet({ setId: PAID_SET }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow(/有料会員/);
  });

  it("有料セットの解説（submitGuestAttempt）は取れない", async () => {
    await signOut();
    const answers = JSON.stringify(Array(20).fill(null));
    await expect(
      client.mutations.submitGuestAttempt({ setId: PAID_SET, answers }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow(/有料会員/);
  });

  it("ログインが必要な startSession は呼べない", async () => {
    await signOut();
    await expect(
      client.mutations.startSession({ setId: FREE_SET, minutes: 100 }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow();
  });
});

describe("クライアントから問題・正解のテーブルを直接読めない", () => {
  // Question・QuestionKey は API の操作そのものを作っていないので、GraphQL のクエリ自体がない
  for (const query of ["query { getQuestion(id: \"alg-0001\") { id } }", "query { getQuestionKey(id: \"alg-0001\") { id answer } }"]) {
    it(query, async () => {
      await loginAs(premium);
      await expect(client.graphql({ query })).rejects.toBeTruthy();
    });
  }

  it("ExamSet などの書き込みの API もない", async () => {
    await loginAs(premium);
    await expect(
      client.graphql({ query: 'mutation { createExamSet(input: {id: "x", number: 1, title: "x", minutes: 1, questionIds: [], isFree: true}) { id } }' }),
    ).rejects.toBeTruthy();
  });
});

describe("無料会員", () => {
  it("有料セットは getSet・startSession とも断られる", async () => {
    await loginAs(free);
    await expect(client.queries.getSet({ setId: PAID_SET }).then(unwrap)).rejects.toThrow(/有料会員/);
    await expect(client.mutations.startSession({ setId: PAID_SET, minutes: 100 }).then(unwrap)).rejects.toThrow(/有料会員/);
  });

  it("有料会員のときに始めたセッションでも、権利が切れたら submitAttempt で解説は返らない", async () => {
    await setPremium(free.sub, true);
    await loginAs(free);
    const started = unwrap(await client.mutations.startSession({ setId: PAID_SET, minutes: 100 }));
    await setPremium(free.sub, false);
    await expect(
      client.mutations.submitAttempt({ sessionId: started.sessionId as string }).then(unwrap),
    ).rejects.toThrow(/有料会員/);
  });

  it("無料セットは解けて、結果が記録される", async () => {
    await loginAs(free);
    const started = unwrap(await client.mutations.startSession({ setId: FREE_SET, minutes: 100 }));
    const answers = JSON.stringify(Array(20).fill("ア"));
    const res = unwrap(await client.mutations.submitAttempt({ sessionId: started.sessionId as string, answers }));
    const attempt = await client.models.Attempt.get({ id: res.attemptId as string });
    expect(attempt.data?.total).toBe(20);
  });
});

describe("他人のデータ", () => {
  it("他人の ExamSession・Attempt は読めず、途中保存・提出もできない", async () => {
    // B がセッションを始めて提出する
    await loginAs(other);
    const started = unwrap(await client.mutations.startSession({ setId: FREE_SET, minutes: 100 }));
    const sessionId = started.sessionId as string;
    const second = unwrap(await client.mutations.startSession({ setId: FREE_SET, minutes: 100 }));
    const res = unwrap(await client.mutations.submitAttempt({ sessionId }));
    const attemptId = res.attemptId as string;

    // A（他人）から読もうとしても、何も返らない
    await loginAs(free);
    expect((await client.models.ExamSession.get({ id: sessionId })).data).toBeNull();
    expect((await client.models.Attempt.get({ id: attemptId })).data).toBeNull();
    const list = await client.models.Attempt.list();
    expect(list.data.some((a) => a.id === attemptId)).toBe(false);
    // 他人の解答中のセッションに、保存・提出もできない
    const flags = JSON.stringify(Array(20).fill(false));
    const answers = JSON.stringify(Array(20).fill("ア"));
    await expect(
      client.mutations.saveSession({ sessionId: second.sessionId as string, answers, flags }).then(unwrap),
    ).rejects.toThrow(/見つかりません/);
    await expect(
      client.mutations.submitAttempt({ sessionId: second.sessionId as string, answers }).then(unwrap),
    ).rejects.toThrow(/見つかりません/);
  });
});

describe("締め切りと2回目の提出", () => {
  it("締め切りを過ぎて届いた解答は使わず、保存済みの解答で採点する。2回目の提出は拒否する", async () => {
    await loginAs(premium);
    const started = unwrap(await client.mutations.startSession({ setId: FREE_SET, minutes: 15 }));
    const sessionId = started.sessionId as string;
    const flags = JSON.stringify(Array(20).fill(false));

    // 締め切りの前に「全部ア」で途中保存しておく
    const savedAnswers = Array(20).fill("ア");
    unwrap(await client.mutations.saveSession({ sessionId, answers: JSON.stringify(savedAnswers), flags }));

    // 終了時刻を1分前に書き換える（猶予30秒も過ぎた状態を作る）
    const { ddb, tables } = adminDdb();
    const tableName = tables.ExamSession ?? readAmplifyOutputs().custom.tables.ExamSession;
    if (!tableName) throw new Error("amplify_outputs.json に ExamSession のテーブル名がありません");
    await ddb.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { id: sessionId },
        UpdateExpression: "SET deadline = :d",
        ExpressionAttributeValues: { ":d": new Date(Date.now() - 60_000).toISOString() },
      }),
    );

    // 締め切りのあとの途中保存は断られる
    await expect(
      client.mutations.saveSession({ sessionId, answers: JSON.stringify(Array(20).fill("イ")), flags }).then(unwrap),
    ).rejects.toThrow(/保存できません/);

    // 締め切りのあとに「全部イ」で提出しても、保存済みの「全部ア」で採点される
    const res = unwrap(
      await client.mutations.submitAttempt({ sessionId, answers: JSON.stringify(Array(20).fill("イ")), flags }),
    );
    expect(res.late).toBe(true);
    const graded = (res.result as { questions: { chosen: string | null }[] }).questions;
    expect(graded.every((q) => q.chosen === "ア")).toBe(true);

    // 2回目の提出は拒否される
    await expect(client.mutations.submitAttempt({ sessionId }).then(unwrap)).rejects.toThrow(/提出済み/);
  });
});
