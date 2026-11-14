/*
  ================================================================
  誤り報告・評価・管理画面（M10）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 5章と、amplify/data/resource.ts の createReport・rateQuestion・Report・Rating を確かめます。

    1. だれが送れるか
       - ゲスト・無料会員は、報告も評価も断られる（画面で隠すだけでなく、サーバーが断る）
    2. 報告（createReport）
       - 種類・文字数・ない問題は断られる
       - 正しい報告は保存され、本人は読める。ほかの人は読めない
       - 続けて送ると「1分」で断られる。その日に10件送っていれば「1日10件」で断られる
       - 本人も、ほかの人も、状態（status）を変えられない。画面から報告を作る・消す API はない
    3. 評価（rateQuestion）
       - 星1〜5 だけ。2回目は上書き（1人1問1件）。ほかの人は読めない
    4. 管理者（admin グループ）
       - すべての報告と評価を読め、報告の状態を変えられる

  ■ メールについて
    正しい報告を1件送るたびに、sandbox の ADMIN_NOTICE_EMAIL あてに通知のメールが1通届きます。
    このテストで成功する報告は、1回の実行で1件だけにしています。

  テスト用の利用者は、ほかのテストと混ざらないように、このテスト専用の名前で作ります。
*/

import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { jstDate } from "../../shared/date";
import { ratingId, REPORT_COMMENT_MAX } from "../../shared/feedback";

import { addToAdminGroup, adminDdb, ensureTestUser, sandboxTables, setPremium, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const QUESTION = "alg-0001"; // 報告・評価に使う問題（プールにある問題）

/** UserStats（連続投稿の制限の値を入れるテーブル）の名前 */
function userStatsTable(): string {
  return sandboxTables(["UserStats"]).UserStats;
}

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

/** ログイン中の利用者で、報告を送る */
function report(category: string, comment?: string, questionId = QUESTION) {
  return client.mutations.createReport({ questionId, category, comment }, { authMode: "userPool" });
}

/** 連続投稿の制限の値（UserStats）を消して、まっさらにする */
async function resetLimit(sub: string) {
  const { ddb } = adminDdb();
  await ddb.send(new DeleteCommand({ TableName: userStatsTable(), Key: { id: sub } }));
}

let free: TestUser; //    無料会員
let premium: TestUser; // 有料会員（報告・評価をする人）
let other: TestUser; //   別の有料会員（他人の報告・評価を読めないことの確認）
let admin: TestUser; //   管理者
let reportId = ""; //     このテストで作った報告の ID

beforeAll(async () => {
  [free, premium, other, admin] = await Promise.all([
    ensureTestUser("fb-free"),
    ensureTestUser("fb-premium"),
    ensureTestUser("fb-other"),
    ensureTestUser("fb-admin"),
  ]);
  await Promise.all([
    setPremium(free.sub, false),
    setPremium(premium.sub, true),
    setPremium(other.sub, true),
    setPremium(admin.sub, false), // 管理者は有料会員でなくても、管理の API を使える
    resetLimit(premium.sub),
    addToAdminGroup(admin.email),
  ]);
}, 60_000);

describe("1. ゲストと無料会員は送れない", () => {
  it("ゲスト（ログインしていない）は、報告も評価も呼べない", async () => {
    await signOut();
    const r = await client.mutations.createReport(
      { questionId: QUESTION, category: "typo", comment: "" },
      { authMode: "identityPool" },
    );
    expect(r.errors?.length).toBeGreaterThan(0);
    const s = await client.mutations.rateQuestion({ questionId: QUESTION, score: 3 }, { authMode: "identityPool" });
    expect(s.errors?.length).toBeGreaterThan(0);
  });

  it("無料会員は「有料会員向け」と断られる", async () => {
    await loginAs(free);
    await expect(report("typo", "誤字です").then(unwrap)).rejects.toThrow("有料会員向け");
    await expect(
      client.mutations.rateQuestion({ questionId: QUESTION, score: 3 }, { authMode: "userPool" }).then(unwrap),
    ).rejects.toThrow("有料会員向け");
  });
});

describe("2. 報告（createReport）", () => {
  it("種類・文字数・ない問題は断られる（どれも回数には数えない）", async () => {
    await loginAs(premium);
    await expect(report("wrong-answer").then(unwrap)).rejects.toThrow("報告の種類を選んでください");
    await expect(report("other", "あ".repeat(REPORT_COMMENT_MAX + 1)).then(unwrap)).rejects.toThrow("500文字まで");
    await expect(report("other", "  ").then(unwrap)).rejects.toThrow("コメントを書いてください");
    await expect(report("typo", "", "no-such-question").then(unwrap)).rejects.toThrow("問題が見つかりません");
  });

  it("正しい報告は保存され、本人は読める", async () => {
    await loginAs(premium);
    const res = unwrap(await report("typo", "  3行目の「，」が抜けています  "));
    reportId = res.id as string;
    expect(reportId).toBeTruthy();

    const own = await client.models.Report.get({ id: reportId }, { authMode: "userPool" });
    expect(own.data).toMatchObject({
      questionId: QUESTION,
      category: "typo",
      comment: "3行目の「，」が抜けています", // 前後の空白は除かれる
      status: "open",
      userId: premium.sub,
    });
  });

  it("続けて送ると「1分」で断られる", async () => {
    await loginAs(premium);
    await expect(report("typo", "もう1件").then(unwrap)).rejects.toThrow("1分ほど時間をおいて");
  });

  it("その日に10件送っていれば「1日10件まで」で断られる", async () => {
    // 1時間前に送ったことにして、今日の件数を10にする（DB を直接書き換える）
    const { ddb } = adminDdb();
    const now = new Date();
    await ddb.send(
      new PutCommand({
        TableName: userStatsTable(),
        Item: {
          id: premium.sub,
          userId: premium.sub,
          lastReportAt: new Date(now.getTime() - 3600_000).toISOString(),
          reportDay: jstDate(now),
          reportCount: 10,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          __typename: "UserStats",
        },
      }),
    );
    await loginAs(premium);
    await expect(report("typo", "11件目").then(unwrap)).rejects.toThrow("1日10件まで");
    // 断られたときは、件数が増えない
    const after = await ddb.send(new GetCommand({ TableName: userStatsTable(), Key: { id: premium.sub } }));
    expect(after.Item?.reportCount).toBe(10);
  });

  it("ほかの人は、その報告を読めない", async () => {
    await loginAs(other);
    const res = await client.models.Report.get({ id: reportId }, { authMode: "userPool" });
    expect(res.data ?? null).toBeNull();
    const list = await client.models.Report.list({ authMode: "userPool" });
    expect(list.data.map((r) => r.id)).not.toContain(reportId);
  });

  it("本人も、ほかの人も、状態を変えられない", async () => {
    for (const user of [premium, other]) {
      await loginAs(user);
      const res = await client.models.Report.update({ id: reportId, status: "done" }, { authMode: "userPool" });
      expect(res.errors?.length).toBeGreaterThan(0);
    }
  });

  it("画面から報告を作る・消す API はない（作るのは Lambda だけ）", async () => {
    await loginAs(premium);
    // 型の上でも create・delete はないので、any にして呼んでみる（AppSync が断るか、関数がない）
    const model = client.models.Report as unknown as Record<string, unknown>;
    for (const op of ["create", "delete"]) {
      const fn = model[op] as ((...args: unknown[]) => Promise<{ errors?: unknown[] }>) | undefined;
      if (!fn) continue;
      const res = await fn(op === "create" ? { userId: premium.sub, questionId: QUESTION } : { id: reportId }, {
        authMode: "userPool",
      }).catch((e: unknown) => ({ errors: [e] }));
      expect(res.errors?.length).toBeGreaterThan(0);
    }
  });
});

describe("3. 評価（rateQuestion）", () => {
  it("星1〜5 だけを受け付け、2回目は上書きになる（1人1問1件）", async () => {
    await loginAs(premium);
    for (const bad of [0, 6]) {
      await expect(
        client.mutations.rateQuestion({ questionId: QUESTION, score: bad }, { authMode: "userPool" }).then(unwrap),
      ).rejects.toThrow("星1〜5");
    }
    unwrap(await client.mutations.rateQuestion({ questionId: QUESTION, score: 3 }, { authMode: "userPool" }));
    unwrap(await client.mutations.rateQuestion({ questionId: QUESTION, score: 5 }, { authMode: "userPool" }));

    const mine = await client.models.Rating.listRatingByUserId({ userId: premium.sub }, { authMode: "userPool" });
    const forQuestion = mine.data.filter((r) => r.questionId === QUESTION);
    expect(forQuestion).toHaveLength(1);
    expect(forQuestion[0]).toMatchObject({ id: ratingId(premium.sub, QUESTION), score: 5 });
  });

  it("ほかの人は、その評価を読めない", async () => {
    await loginAs(other);
    const res = await client.models.Rating.get({ id: ratingId(premium.sub, QUESTION) }, { authMode: "userPool" });
    expect(res.data ?? null).toBeNull();
  });
});

describe("4. 管理者（admin グループ）", () => {
  it("すべての報告と評価を読め、報告の状態を変えられる", async () => {
    await loginAs(admin);
    const reports = await client.models.Report.list({ authMode: "userPool", limit: 1000 });
    expect(reports.errors ?? []).toEqual([]);
    expect(reports.data.map((r) => r.id)).toContain(reportId);

    const ratings = await client.models.Rating.list({ authMode: "userPool", limit: 1000 });
    expect(ratings.data.map((r) => r.id)).toContain(ratingId(premium.sub, QUESTION));

    const updated = await client.models.Report.update({ id: reportId, status: "done" }, { authMode: "userPool" });
    expect(updated.errors ?? []).toEqual([]);
    expect(updated.data?.status).toBe("done");
  });
});
