/*
  ================================================================
  認可のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/08-roadmap.md の M2 の完了条件と、02-data-model.md 2-4 の「テスト必須」を確かめます。

    1. 他人の Attempt・ExamSession を読めない
    2. クライアントから Question・QuestionKey を直接読めない
    3. ゲスト（ログインしていない人）は、模擬試験の第1〜3回・練習の第1〜5回だけ解ける。それより後の回は、
       本文も採点も断られる（shared/guest-access.ts）。ログインした人は、どの回も解ける
       （2026-11-16 に有料プランをやめ、すべて無料にしました。以前の有料セット mock-02 でも確かめます）
    4. 締め切り（deadline＋猶予）を過ぎて送られた解答は採点に使われず、保存済みの解答で採点される
    5. 2回目の提出は拒否される
    6. 1問ずつモード・解き直し（M3）は、ログインした人ならだれでも使える。ゲストは使えない
       （解いた記録を本人と結びつけて残す機能なので、ログインが必要です）

  画面と同じ Amplify のライブラリで API を呼び、AppSync・Lambda の認可が本当に効いているかを見ます。
  （単体テスト〈npm run test〉とは別に実行します。AWS への通信があり、時間がかかるため）
*/

import fs from "node:fs";
import path from "node:path";

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import { readAmplifyOutputs } from "../../scripts/lib/amplify-outputs";
import outputs from "../../amplify_outputs.json";
import { GUEST_LOGIN_REQUIRED_MESSAGE } from "../../shared/guest-access";

import { adminDdb, ensureTestUser, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const FIRST_SET = "mock-01"; // 模擬試験 第1回（20問）
/*
  模擬試験 第2回。以前は有料会員だけが解けたセットです。
  すべて無料にしたあとも、サーバー側に「有料なら断る」処理が残っていないかを、このセットで確かめます。
*/
const FORMERLY_PAID_SET = "mock-02";

/*
  ゲストが解けない回（ログインが必要な回）。模擬試験は第4回から、練習は第6回から（shared/guest-access.ts）。
  境目のすぐ後の回で、サーバーが断ることを確かめます。
*/
const LOGIN_ONLY_SETS = ["mock-04", "practice-06"];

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

/*
  有料プランがなくなったので、「無料会員」「有料会員」の区別はありません。
  ログインした利用者 A と、「他人のデータを読めないか」を確かめるための別の利用者 B の2人を使います。
*/
let member: TestUser; // ログインした利用者 A
let other: TestUser; //  別の利用者 B

beforeAll(async () => {
  [member, other] = await Promise.all([ensureTestUser("a"), ensureTestUser("b")]);
}, 60_000);

describe("ゲスト", () => {
  it("どのセットの本文も読める（以前の有料セットも）。本文に正解・解説は含まれない", async () => {
    await signOut();
    for (const setId of [FIRST_SET, FORMERLY_PAID_SET]) {
      const set = unwrap(await client.queries.getSet({ setId }, { authMode: "identityPool" }));
      expect((set.bodies as unknown[]).length).toBe(20);
      /*
        すべて無料になっても「正解と解説はブラウザに先に送らない」ルール（CLAUDE.md）は変わりません。
        採点の前に正解がわかってしまうと、演習にならないからです。
      */
      expect(JSON.stringify(set)).not.toMatch(/"answer"|"aim"|"choiceNotes"/);
    }
  });

  it("以前の有料セットも、submitGuestAttempt で採点と解説が返る", async () => {
    await signOut();
    const answers = JSON.stringify(Array(20).fill(null));
    const res = unwrap(
      await client.mutations.submitGuestAttempt({ setId: FORMERLY_PAID_SET, answers }, { authMode: "identityPool" }),
    );
    /*
      結果の形は amplify/functions/submit-guest-attempt/handler.ts を参照。
      採点したあとなので、20問ぶんの採点結果（result）と、正解・解説（keys）の両方が返ればよい。
    */
    expect((res.result as { questions: unknown[] }).questions.length).toBe(20);
    expect((res.keys as unknown[]).length).toBe(20);
  });

  /*
    ログインが必要な回は、画面で案内を出すだけでなく、サーバーでも断ることを確かめます。
    画面を通さずに API を直接呼ばれても、本文も正解・解説も返さないためです（CLAUDE.md の「絶対に守るルール」2）。
  */
  for (const setId of LOGIN_ONLY_SETS) {
    it(`${setId}（ログインが必要な回）は、本文も採点も断られる`, async () => {
      await signOut();
      await expect(client.queries.getSet({ setId }, { authMode: "identityPool" }).then(unwrap)).rejects.toThrow(
        GUEST_LOGIN_REQUIRED_MESSAGE,
      );
      const count = setId.startsWith("mock") ? 20 : 5;
      const answers = JSON.stringify(Array(count).fill(null));
      await expect(
        client.mutations.submitGuestAttempt({ setId, answers }, { authMode: "identityPool" }).then(unwrap),
      ).rejects.toThrow(GUEST_LOGIN_REQUIRED_MESSAGE);
    });
  }

  it("ログインが必要な startSession は呼べない", async () => {
    await signOut();
    await expect(
      client.mutations.startSession({ setId: FIRST_SET, minutes: 100 }, { authMode: "identityPool" }).then(unwrap),
    ).rejects.toThrow();
  });
});

describe("クライアントから問題・正解のテーブルを直接読めない", () => {
  // Question・QuestionKey は API の操作そのものを作っていないので、GraphQL のクエリ自体がない
  for (const query of ["query { getQuestion(id: \"alg-0001\") { id } }", "query { getQuestionKey(id: \"alg-0001\") { id answer } }"]) {
    it(query, async () => {
      await loginAs(member);
      await expect(client.graphql({ query })).rejects.toBeTruthy();
    });
  }

  it("ExamSet などの書き込みの API もない", async () => {
    await loginAs(member);
    await expect(
      client.graphql({ query: 'mutation { createExamSet(input: {id: "x", number: 1, title: "x", minutes: 1, questionIds: [], isFree: true}) { id } }' }),
    ).rejects.toBeTruthy();
  });
});

describe("ログインした利用者", () => {
  /*
    ログインした人は、どのセットでも startSession → submitAttempt で解けて、結果が記録されることを確かめます。
    以前の有料セット（mock-02）と、ゲストには断る回（mock-04）でも同じように動くことも見ます。
  */
  for (const setId of [FIRST_SET, FORMERLY_PAID_SET, "mock-04"]) {
    it(`${setId} を解けて、結果が記録される`, async () => {
      await loginAs(member);
      const set = unwrap(await client.queries.getSet({ setId }));
      expect((set.bodies as unknown[]).length).toBe(20);
      const started = unwrap(await client.mutations.startSession({ setId, minutes: 100 }));
      const answers = JSON.stringify(Array(20).fill("ア"));
      const res = unwrap(await client.mutations.submitAttempt({ sessionId: started.sessionId as string, answers }));
      const attempt = await client.models.Attempt.get({ id: res.attemptId as string });
      expect(attempt.data?.total).toBe(20);
    });
  }
});

describe("他人のデータ", () => {
  it("他人の ExamSession・Attempt は読めず、途中保存・提出もできない", async () => {
    // B がセッションを始めて提出する
    await loginAs(other);
    const started = unwrap(await client.mutations.startSession({ setId: FIRST_SET, minutes: 100 }));
    const sessionId = started.sessionId as string;
    const second = unwrap(await client.mutations.startSession({ setId: FIRST_SET, minutes: 100 }));
    const res = unwrap(await client.mutations.submitAttempt({ sessionId }));
    const attemptId = res.attemptId as string;

    // A（他人）から読もうとしても、何も返らない
    await loginAs(member);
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
    await loginAs(member);
    const started = unwrap(await client.mutations.startSession({ setId: FIRST_SET, minutes: 15 }));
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

// ---------------------------------------------------------------
// 1問ずつモード・間違えた問題の解き直し（M3）
// ---------------------------------------------------------------

/** 手元の問題ファイルを読む（テストの答え合わせ用。正解はテストの側だけが知っている） */
function readContent(kind: "body" | "key", id: string) {
  return JSON.parse(fs.readFileSync(path.join("content", "questions", kind, `${id}.json`), "utf8"));
}

/** 手元の問題ファイルから、条件に合う問題の数を数える */
function countLocal(pred: (b: { category: string; subCategory: string; difficulty: number }) => boolean): number {
  return fs
    .readdirSync(path.join("content", "questions", "body"))
    .map((f) => readContent("body", f.replace(/\.json$/, "")))
    .filter((b) => b.status !== "discarded" && pred(b)).length;
}

describe("1問ずつモード・解き直し（M3）", () => {
  it("ゲストは、3つとも呼べない（AppSync の認可ルールで断られる）", async () => {
    await signOut();
    const guest = { authMode: "identityPool" as const };
    await expect(client.queries.getQuestions({}, guest).then(unwrap)).rejects.toBeTruthy();
    await expect(client.queries.getRetryQuestions(guest).then(unwrap)).rejects.toBeTruthy();
    await expect(client.mutations.submitSingle({ questionId: "sec-0001", chosen: "ア" }, guest).then(unwrap)).rejects.toBeTruthy();
  });

  it("ログインした利用者：分野・難易度で絞り込める。正解・解説は含まれない", async () => {
    await loginAs(member);
    const res = unwrap(await client.queries.getQuestions({ category: "security", difficulty: 1 }));
    const expected = countLocal((b) => b.category === "security" && b.difficulty === 1);
    expect(res.total).toBe(expected);
    const questions = res.questions as { body: Record<string, unknown> }[];
    expect(questions.length).toBe(Math.min(expected, 10));
    for (const q of questions) {
      expect(q.body.category).toBe("security");
      expect(q.body.difficulty).toBe(1);
    }
    // 正解・解説の項目が混ざっていない
    const text = JSON.stringify(res);
    expect(text).not.toMatch(/"answer"|"aim"|"choiceNotes"/);
  });

  /*
    細かい分野・難易度の一覧（2026-12-01 UI の見直し。チェックでいくつでも選べるようにした）。
    一覧の中身が決まった値かどうかは、サーバー（parseFilter）が1つずつ確かめる（CLAUDE.md の「絶対に守るルール」2）
  */
  it("ログインした利用者：細かい分野・難易度の一覧で絞れ、分類ごとの数（pool）も返る。知らない値・空の一覧は断られる", async () => {
    await loginAs(member);
    const res = unwrap(await client.queries.getQuestions({ subCategories: ["array", "crypto"], difficulties: [1, 2] }));
    const expected = countLocal(
      (b) => (b.subCategory === "array" || b.subCategory === "crypto") && (b.difficulty === 1 || b.difficulty === 2),
    );
    expect(res.total).toBe(expected);
    for (const q of res.questions as { body: Record<string, unknown> }[]) {
      expect(["array", "crypto"]).toContain(q.body.subCategory);
      expect([1, 2]).toContain(q.body.difficulty);
    }
    const pool = res.pool as { subCategory: Record<string, number>; difficulty: Record<string, number> };
    expect(pool.subCategory.array).toBe(countLocal((b) => b.subCategory === "array"));
    expect(pool.difficulty["3"]).toBe(countLocal((b) => b.difficulty === 3));
    expect(JSON.stringify(res)).not.toMatch(/"answer"|"aim"|"choiceNotes"/);

    await expect(client.queries.getQuestions({ subCategories: ["array", "unknown"] }).then(unwrap)).rejects.toThrow(/条件/);
    await expect(client.queries.getQuestions({ difficulties: [1, 4] }).then(unwrap)).rejects.toThrow(/条件/);
    await expect(client.queries.getQuestions({ subCategories: [] }).then(unwrap)).rejects.toThrow(/条件/);
  });

  it("ログインした利用者：決まっていない条件・選択肢の範囲の外の答えは断られる", async () => {
    await loginAs(member);
    await expect(client.queries.getQuestions({ category: "network" }).then(unwrap)).rejects.toThrow(/条件/);
    const body = readContent("body", "sec-0002");
    const outside = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ"][body.optionCount];
    await expect(client.mutations.submitSingle({ questionId: "sec-0002", chosen: outside }).then(unwrap)).rejects.toThrow(/範囲/);
  });

  it("ログインした利用者：まちがえると解き直しの対象になり、正解すると「克服済み」になって外れる", async () => {
    await loginAs(member);
    const id = "sec-0001";
    const answer = readContent("key", id).answer as string;
    const wrong = answer === "ア" ? "イ" : "ア";

    const miss = unwrap(await client.mutations.submitSingle({ questionId: id, chosen: wrong }));
    expect(miss.correct).toBe(false);
    expect((miss.key as { answer: string }).answer).toBe(answer); // 採点のあとには解説が返る

    const retry1 = unwrap(await client.queries.getRetryQuestions());
    const ids1 = (retry1.questions as { id: string }[]).map((q) => q.id);
    // 10問より多くまちがえていると、先頭の10問に入らないことがあるので、数でも確かめる
    expect(ids1.includes(id) || (retry1.total as number) > 10).toBe(true);

    const hit = unwrap(await client.mutations.submitSingle({ questionId: id, chosen: answer }));
    expect(hit.correct).toBe(true);
    expect(hit.overcame).toBe(true);

    const retry2 = unwrap(await client.queries.getRetryQuestions());
    expect((retry2.questions as { id: string }[]).some((q) => q.id === id)).toBe(false);
    expect(retry2.total).toBe((retry1.total as number) - 1);
  });
});
