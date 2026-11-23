/*
  ================================================================
  SNS シェア（M12）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 7章と 02-data-model.md 2-5 を、本物の Lambda（submitGuestAttempt・createShareCard）と
  DynamoDB（ShareCard）で確かめます。トークンの署名・期限の細かい場合分けは
  amplify/functions/_lib/share-token.test.ts（単体テスト）で確かめているので、ここでは
  「サーバーでも本当に断られるか」「カードに個人の情報が入らないか」を中心に確かめます。

    1. ゲスト：採点（submitGuestAttempt）でトークンを受け取り、それでカードを作れる。
       カードの数値は採点の結果と同じ。同じトークンなら同じカード（ID が同じ）。別の採点なら別のカード
    2. 書き換えたトークン・形の違うトークン・どちらも渡さない・両方渡す、は断られ、カードはできない
    3. ログインした人：自分の受験ID でカードを作れる（数値は保存された Attempt と同じ）。同じ受験なら同じカード。
       ほかの人の受験ID・ゲストが受験ID を渡したときは断られる
    4. カードは userId を持たず、ttl（90日後）がある。ゲストもカードを ID で読めるが、一覧（list）はなく、
       画面から直接作る・書き換える・消す API もない

  ■ 後片付け
    このテストで作ったカードの ID を覚えておき、最後に管理者の権限（adminDdb）で消します。
*/

import fs from "node:fs";
import path from "node:path";

import { DeleteCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { isShareId, SHARE_CARD_TTL_DAYS, type ShareCardContent } from "../../shared/share-card";

import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();
const { ddb } = adminDdb();
const T = sandboxTables(["ShareCard"] as const);

const PRACTICE_SET = "practice-01"; // 練習 第1回（ゲストも解ける）
const MOCK_SET = "mock-01"; //         模擬試験 第1回（ゲストも解ける）

let a: TestUser; // カードを作る人
let b: TestUser; // 別の利用者（A の受験ID でカードを作れないことの確認）

/** このテストで作ったカードの ID（後片付けで消す） */
const created = new Set<string>();

// ---------------------------------------------------------------
// 道具
// ---------------------------------------------------------------

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut().catch(() => undefined);
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/** API の結果から JSON を取り出す。エラーなら、Lambda のメッセージ付きの例外にする */
function unwrap<V>(res: { data?: unknown; errors?: { message: string }[] }): V {
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as V;
}

/** セットの問題IDの一覧を、手元のセットのファイル（content/sets/sets.json）から読む */
function questionIdsOf(setId: string): string[] {
  const file = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"));
  return file.sets.find((s: { id: string }) => s.id === setId).questionIds;
}

/** submitGuestAttempt の返り値のうち、このテストで使う部分 */
type GuestGraded = {
  result: { mode: string; score: number | null; correctCount: number; total: number };
  shareToken: string;
};

/** ゲストとして、何も答えずにセットを採点してもらう（トークンを受け取るため） */
async function gradeAsGuest(setId: string): Promise<GuestGraded> {
  await signOut().catch(() => undefined);
  const answers = JSON.stringify(questionIdsOf(setId).map(() => null));
  return unwrap<GuestGraded>(
    await client.mutations.submitGuestAttempt({ setId, answers }, { authMode: "identityPool" }),
  );
}

type Created = { shareId: string; card: ShareCardContent };

/** カードを作る。できたら後片付けの一覧に入れる */
async function share(
  args: { attemptId?: string; token?: string },
  authMode: "userPool" | "identityPool",
): Promise<Created> {
  const res = unwrap<Created>(await client.mutations.createShareCard(args, { authMode }));
  created.add(res.shareId);
  return res;
}

/** 管理者の権限で、カードを DB から直接読む（userId がないこと・ttl を確かめるため） */
async function readCardItem(shareId: string): Promise<Record<string, unknown> | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: T.ShareCard, Key: { id: shareId } }));
  return res.Item;
}

/** トークンの中身（JSON）を書き換える。署名はそのまま（＝偽物になる） */
function tamper(token: string, change: Record<string, unknown>): string {
  const [body, signature] = token.split(".");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  const forged = Buffer.from(JSON.stringify({ ...payload, ...change })).toString("base64url");
  return `${forged}.${signature}`;
}

beforeAll(async () => {
  [a, b] = await Promise.all([ensureTestUser("share-card-a"), ensureTestUser("share-card-b")]);
});

afterAll(async () => {
  await signOut().catch(() => undefined);
  await Promise.all(
    [...created].map((id) => ddb.send(new DeleteCommand({ TableName: T.ShareCard, Key: { id } }))),
  );
});

// ---------------------------------------------------------------
// テスト
// ---------------------------------------------------------------

describe("1. ゲスト：採点のトークンでカードを作る", () => {
  it("トークンでカードを作ると、数値は採点の結果と同じで、連続日数・受験日は入らない", async () => {
    const graded = await gradeAsGuest(MOCK_SET);
    expect(typeof graded.shareToken).toBe("string");

    const { shareId, card } = await share({ token: graded.shareToken }, "identityPool");
    expect(isShareId(shareId)).toBe(true);
    expect(card).toEqual({
      mode: "mock",
      score: graded.result.score,
      correctCount: graded.result.correctCount,
      total: graded.result.total,
      streak: null,
      daysToExam: null,
    });
  });

  it("同じトークンでもう一度作ると、同じカード（ID が同じ）。別の採点のトークンなら別のカード", async () => {
    const first = await gradeAsGuest(PRACTICE_SET);
    const x = await share({ token: first.shareToken }, "identityPool");
    const y = await share({ token: first.shareToken }, "identityPool");
    expect(y.shareId).toBe(x.shareId);

    // 同じセット・同じ点数（全問未解答）でも、採点ごとにトークンが違うので、カードも別になる
    const second = await gradeAsGuest(PRACTICE_SET);
    const z = await share({ token: second.shareToken }, "identityPool");
    expect(z.shareId).not.toBe(x.shareId);
  });
});

describe("2. 偽物のトークン・おかしな引数は断られる", () => {
  it("得点を書き換えたトークンは断られる", async () => {
    const graded = await gradeAsGuest(MOCK_SET);
    const forged = tamper(graded.shareToken, { score: 1000, correctCount: 20 });
    await expect(share({ token: forged }, "identityPool")).rejects.toThrow("シェアの情報が正しくありません");
  });

  it("期限を延ばしたトークンも断られる（期限も署名の対象）", async () => {
    const graded = await gradeAsGuest(MOCK_SET);
    const forged = tamper(graded.shareToken, { exp: 9_999_999_999 });
    await expect(share({ token: forged }, "identityPool")).rejects.toThrow("シェアの情報が正しくありません");
  });

  it("形の違うトークンは断られる", async () => {
    for (const token of ["abc", "a.b.c", "x".repeat(2000)]) {
      await expect(share({ token }, "identityPool")).rejects.toThrow("シェアの情報が正しくありません");
    }
  });

  it("受験ID とトークンを両方渡す・どちらも渡さないときは断られる", async () => {
    const graded = await gradeAsGuest(PRACTICE_SET);
    await expect(share({ attemptId: "x", token: graded.shareToken }, "identityPool")).rejects.toThrow(
      "どちらか1つ",
    );
    await expect(share({}, "identityPool")).rejects.toThrow("どちらか1つ");
  });
});

describe("3. ログインした人：自分の受験ID でカードを作る", () => {
  let attemptId: string;
  let saved: { score: number | null; correctCount: number; total: number };

  beforeAll(async () => {
    // 練習を1回解いて、受験の記録（Attempt）を作る
    await loginAs(a);
    const started = unwrap<{ sessionId: string }>(
      await client.mutations.startSession({ setId: PRACTICE_SET, minutes: null }, { authMode: "userPool" }),
    );
    const submitted = unwrap<{ attemptId: string; result: typeof saved }>(
      await client.mutations.submitAttempt(
        { sessionId: started.sessionId, answers: JSON.stringify(questionIdsOf(PRACTICE_SET).map(() => null)) },
        { authMode: "userPool" },
      ),
    );
    attemptId = submitted.attemptId;
    saved = submitted.result;
  });

  it("本人は受験ID でカードを作れ、数値は保存された結果と同じ。同じ受験なら同じカード", async () => {
    await loginAs(a);
    const x = await share({ attemptId }, "userPool");
    expect(x.card).toMatchObject({
      mode: "practice",
      score: saved.score,
      correctCount: saved.correctCount,
      total: saved.total,
    });
    /*
      連続学習日数は、いま提出したので1日以上になる（UserStats は submitAttempt が更新する。M11）。
      受験日は、このテストの利用者には設定していないので空
    */
    expect(x.card.streak).toBeGreaterThanOrEqual(1);

    const y = await share({ attemptId }, "userPool");
    expect(y.shareId).toBe(x.shareId);
  });

  it("ほかの人（B）は、A の受験ID でカードを作れない", async () => {
    await loginAs(b);
    await expect(share({ attemptId }, "userPool")).rejects.toThrow("受験の記録が見つかりません");
  });

  it("ゲストは受験ID でカードを作れない（ログインが必要）", async () => {
    await signOut();
    await expect(share({ attemptId }, "identityPool")).rejects.toThrow("ログインが必要です");
  });
});

describe("4. カードの中身と、画面から使える API", () => {
  it("DB のカードには userId がなく、ttl は約90日後", async () => {
    const graded = await gradeAsGuest(MOCK_SET);
    const { shareId } = await share({ token: graded.shareToken }, "identityPool");
    const item = await readCardItem(shareId);
    expect(item).toBeDefined();
    expect(item).not.toHaveProperty("userId");
    const days = ((item?.ttl as number) - Date.now() / 1000) / 86400;
    expect(days).toBeGreaterThan(SHARE_CARD_TTL_DAYS - 1);
    expect(days).toBeLessThanOrEqual(SHARE_CARD_TTL_DAYS);
  });

  it("ゲストはカードを ID で読めるが、ない ID は null", async () => {
    const graded = await gradeAsGuest(PRACTICE_SET);
    const { shareId, card } = await share({ token: graded.shareToken }, "identityPool");
    await signOut();
    const got = await client.models.ShareCard.get({ id: shareId }, { authMode: "identityPool" });
    expect(got.data).toMatchObject({ mode: card.mode, correctCount: card.correctCount, total: card.total });

    const none = await client.models.ShareCard.get({ id: "A".repeat(22) }, { authMode: "identityPool" });
    expect(none.data).toBeNull();
  });

  it("一覧（list）・作る・書き換える・消す API はない（書けるのは Lambda だけ）", async () => {
    /*
      amplify/data/resource.ts で disableOperations（list と、作る・書き換える・消すの API を作らない設定）にしてあるので、
      型の上でも関数がありません。型を外して実行時にも無いことを確かめます（study-diary.test.ts と同じやり方）。
      万一関数があっても、呼んで失敗する（サーバーにその操作がない）ことを確かめます。
    */
    await loginAs(a);
    const model = client.models.ShareCard as unknown as Record<string, unknown>;
    for (const op of ["list", "create", "update", "delete"]) {
      if (typeof model[op] === "function") {
        const arg = op === "list" ? {} : { id: "A".repeat(22), mode: "mock", score: 1000, correctCount: 20, total: 20 };
        const res = (await (model[op] as (x: unknown) => Promise<{ data?: unknown; errors?: unknown[] }>)(arg).catch(
          (e: unknown) => ({ errors: [e] }),
        )) as { data?: unknown; errors?: unknown[] };
        expect(res.errors?.length ?? 0).toBeGreaterThan(0);
      } else {
        expect(model[op]).toBeUndefined();
      }
    }
  });
});
