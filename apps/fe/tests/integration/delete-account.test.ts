/*
  ================================================================
  退会（deleteAccount）のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/05-operations.md 5章と、08-roadmap.md の M6 の完了条件
  「退会で本人のデータと Cognito ユーザーが消える（テスト）」を確かめます。

    1. ゲスト（ログインしていない人）は deleteAccount を呼べない
    2. 退会すると、本人のデータ（ExamSession・Attempt・AnswerHistory・Entitlement・UserSettings・UserStats・
       Rating・PassPurchase・StudyDiary〈学習日記。M15〉・AWS AI の AifSession・AifAttempt・AifAnswerHistory〈MX-7 後半〉）が消え、Report は本人と結びつかない userId に置き換わり、Cognito の利用者が無くなる
    3. 別の利用者のデータは消えない
    4. 冪等性（べきとうせい＝同じ操作を何回くり返しても、結果が1回目と同じになる性質）：
       途中まで消えた状態から呼んでも成功し、残りが消える。Cognito の利用者が消えたあとに、
       まだ有効な古いトークンでもう一度呼んでも成功し、何も作り直されない

  ■ 有料プランをやめたあとの Entitlement・PassPurchase（2026-11-16）
    すべて無料にしたので、Stripe（決済）を使った解約の確かめ（以前の 5）はなくしました（ブランチ paid-version に残っています）。
    Entitlement（権利）と PassPurchase（3か月パックの購入記録）のテーブルは、本番の古いデータを壊さないために
    残してあり、今は何も書き込みません。ただし、有料プランのころに作られた本人の記録は退会で消すべきなので、
    2 のテストではこの2つにもデータを入れて、ほかのテーブルと同じように消えることを確かめます。

  ■ 使い捨ての利用者
    退会させた利用者は元に戻せません。ほかのテストと共有している利用者（ensureTestUser の "a"・"b" など）を
    使うと、ほかのテストが動かなくなるので、このテストでは毎回新しい利用者を作ります（createDisposableUser）。
    テストが途中で失敗しても残らないように、afterAll で利用者・データを必ず片付けます。

  ■ データの入れ方
    本人のデータは、画面の API ではなく DynamoDB に直接入れます（adminDdb）。
    受験の API（startSession → submitAttempt）で作ると時間がかかり、また Rating・Report などはまだ作る API がないためです。
    退会の Lambda は「userId の索引」や「id ＝ sub」で本人のデータを探すので、同じ形で入れておけば、
    API で作ったデータと同じように消えるはずです。

  ■ API の呼び方
    deleteAccount は、generateClient の client.mutations.deleteAccount ではなく、GraphQL の文字列で呼びます
    （client.graphql）。Lambda の返り値の JSON（a.json）と、エラーのときの errors を、Amplify の加工を通さずに
    そのまま見たいためです（エラーの内容をテストの失敗の表示に出すため。callDeleteAccount を参照）。
*/

import { randomUUID } from "node:crypto";

import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";

import {
  adminDdb,
  cognitoUserExists,
  createDisposableUser,
  deleteDisposableUser,
  ensureTestUser,
  sandboxTables,
  type DisposableUser,
  type TestUser,
} from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();
const { ddb } = adminDdb();

/** このテストで使うテーブル（amplify_outputs.json の custom.tables のキー ＝ モデルの名前） */
const T = sandboxTables([
  "ExamSession",
  "Attempt",
  "AnswerHistory",
  "Entitlement",
  "UserSettings",
  "UserStats",
  "Report",
  "Rating",
  "PassPurchase",
  "StudyDiary",
  "AifSession",
  "AifAttempt",
  "AifAnswerHistory",
] as const);
type TableName = keyof typeof T;

/** 退会の API（引数なし。返り値は JSON） */
const DELETE_ACCOUNT = "mutation DeleteAccount { deleteAccount }";

// ---------------------------------------------------------------
// 後片付けのための記録（失敗しても afterAll で全部消す）
// ---------------------------------------------------------------

/** このテストが作った DynamoDB の項目（テーブルと id） */
const createdItems: { table: TableName; id: string }[] = [];
/** このテストが作った使い捨ての利用者 */
const disposableUsers: DisposableUser[] = [];

afterAll(async () => {
  // signOut は、Cognito の利用者がもう消えていると失敗することがあるので、失敗しても先へ進む
  await signOut().catch(() => undefined);
  for (const { table, id } of createdItems) {
    await ddb.send(new DeleteCommand({ TableName: T[table], Key: { id } })).catch(() => undefined);
  }
  for (const u of disposableUsers) {
    // 退会のテストが失敗して残った場合に備えて、id ＝ sub の項目も消す
    for (const table of ["Entitlement", "UserSettings", "UserStats"] as const) {
      await ddb.send(new DeleteCommand({ TableName: T[table], Key: { id: u.sub } })).catch(() => undefined);
    }
    await deleteDisposableUser(u).catch(() => undefined);
  }
}, 120_000);

// ---------------------------------------------------------------
// 道具
// ---------------------------------------------------------------

/** 使い捨ての利用者を作り、後片付けの一覧に入れる */
async function newUser(label: string): Promise<DisposableUser> {
  const u = await createDisposableUser(label);
  disposableUsers.push(u);
  return u;
}

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut().catch(() => undefined);
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/**
 * deleteAccount を呼ぶ。
 * Amplify の graphql は、エラーのときに「errors の入った結果」をそのまま投げるので、
 * テストの失敗の表示が分かりやすいように、メッセージ付きの Error に直して投げ直す。
 *
 * @param authMode 省略したらログイン中の利用者（userPool）。"identityPool" ならゲスト
 * @returns Lambda の返り値（JSON を読んだもの）
 */
async function callDeleteAccount(authMode?: "identityPool"): Promise<unknown> {
  try {
    const res = (await client.graphql({ query: DELETE_ACCOUNT, ...(authMode ? { authMode } : {}) })) as {
      data?: { deleteAccount?: unknown };
      errors?: { message: string }[];
    };
    if (res.errors?.length) throw new Error(res.errors[0].message);
    const raw = res.data?.deleteAccount;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (e) {
    const errors = (e as { errors?: { message: string }[] }).errors;
    if (errors?.length) throw new Error(errors.map((x) => x.message).join(" / "));
    throw e;
  }
}

/** DynamoDB に1件入れ、後片付けの一覧に入れる。Amplify が作る項目（__typename・日時）も付ける */
async function put(table: TableName, item: Record<string, unknown> & { id: string }) {
  const now = new Date().toISOString();
  await ddb.send(
    new PutCommand({
      TableName: T[table],
      Item: { createdAt: now, updatedAt: now, __typename: table, ...item },
    }),
  );
  createdItems.push({ table, id: item.id });
}

/** 1件読む（強い整合性の読み込み＝直前の書き込み・削除が必ず反映された値を読む） */
async function read(table: TableName, id: string) {
  const res = await ddb.send(new GetCommand({ TableName: T[table], Key: { id }, ConsistentRead: true }));
  return res.Item as Record<string, unknown> | undefined;
}

/** 本人のデータとして入れた項目（退会で消えるはずのもの） */
type Seeded = { owned: { table: TableName; id: string }[]; reportId: string };

/**
 * 利用者のデータを、各テーブルに1件ずつ入れる。
 *
 * @param sub 利用者の sub
 * @param only 入れるテーブルを絞る（冪等性のテストで「途中まで消えた状態」を作るため）。省略したら全部
 * @returns 入れた項目の id（退会のあとに消えたかを確かめるため）
 */
async function seedUserData(sub: string, only?: readonly TableName[]): Promise<Seeded> {
  const tag = `itest-del-${randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const want = (t: TableName) => !only || only.includes(t);
  const owned: Seeded["owned"] = [];
  const add = async (table: TableName, item: Record<string, unknown> & { id: string }) => {
    if (!want(table)) return;
    await put(table, item);
    owned.push({ table, id: item.id });
  };

  await add("ExamSession", {
    id: `${tag}-session`, userId: sub, setId: "mock-01", mode: "mock", startedAt: now,
    minutes: 100, deadline: now, answers: "[]", flags: "[]", current: 0, status: "submitted",
  });
  await add("Attempt", {
    id: `${tag}-attempt`, userId: sub, setId: "mock-01", mode: "mock", correctCount: 0, total: 20,
    score: 0, durationSec: 60, byCategory: "{}", submittedAt: now,
  });
  await add("AnswerHistory", {
    id: `${tag}-history`, userId: sub, questionId: "alg-0001", attemptId: `${tag}-attempt`,
    mode: "mock", chosen: "ア", correct: false, answeredAt: now,
  });
  await add("Rating", { id: `${sub}#alg-0001`, userId: sub, questionId: "alg-0001", score: 4 });
  await add("PassPurchase", {
    id: `cs_${tag}`, userId: sub, paidAt: now, expiresAfter: new Date(Date.now() + 90 * 86_400_000).toISOString(),
  });
  /*
    学習日記（M15）。id は "<sub>#<日付>"（shared/study-diary.ts の diaryId）。
    1人1日1件なので、本物と同じ形で入れれば、退会の Lambda は userId＋date の索引で見つけて消すはず
  */
  await add("StudyDiary", {
    id: `${sub}#2026-11-01`, userId: sub, date: "2026-11-01", minutes: 30, mood: "good", memo: "テストの日記",
  });
  // AWS AI プラクティショナーの記録（MX-7 後半。基本情報とは別の表）。退会のときに一緒に消えるはず
  await add("AifSession", {
    id: `${tag}-aif-session`, userId: sub, setId: "aif-mock-01", startedAt: now, minutes: 90, deadline: now,
    answers: "{}", status: "submitted",
  });
  await add("AifAttempt", {
    id: `${tag}-aif-attempt`, userId: sub, setId: "aif-mock-01", mode: "mock", correctCount: 0, total: 65, rate: 0,
    durationSec: 60, byDomain: "[]", submittedAt: now,
  });
  await add("AifAnswerHistory", {
    id: `${tag}-aif-history`, userId: sub, questionId: "aif-0001", attemptId: `${tag}-aif-attempt`,
    mode: "mock", chosen: "A", correct: false, answeredAt: now,
  });
  /*
    1人1件のデータ（id ＝ sub）。Entitlement は有料プランのころの記録（今は何も書き込まない）だが、
    古い記録が残っている利用者が退会したときにも消えることを確かめるため、入れておく
  */
  await add("Entitlement", { id: sub, userId: sub, passExpiresAt: now });
  await add("UserSettings", { id: sub, userId: sub, examDate: "2027-04-18", fontScale: 120 });
  await add("UserStats", { id: sub, userId: sub, currentStreak: 3, longestStreak: 5, lastStudyDate: "2026-11-09" });

  // 誤り報告は消さずに、だれのものか分からなくする（問題の修正に使うため。05-operations.md 5章）
  const reportId = `${tag}-report`;
  if (want("Report")) {
    await put("Report", {
      id: reportId, userId: sub, questionId: "alg-0001", category: "typo", comment: "テストの報告", status: "open",
    });
  }
  return { owned, reportId };
}

/** 入れた項目のうち、まだ残っているもの（退会のあとは空のはず） */
async function remaining(seeded: Seeded) {
  const left: string[] = [];
  for (const { table, id } of seeded.owned) if (await read(table, id)) left.push(`${table}:${id}`);
  return left;
}

/** Report が本人と結びつかなくなっているかを確かめる（項目は残る） */
async function expectReportAnonymized(reportId: string, sub: string) {
  const report = await read("Report", reportId);
  expect(report).toBeDefined(); // 消えずに残る（内容は問題の修正に使う）
  expect(report?.questionId).toBe("alg-0001");
  expect(String(report?.userId ?? "")).not.toContain(sub);
}

// ---------------------------------------------------------------
// 1. ゲスト
// ---------------------------------------------------------------

describe("ゲスト", () => {
  it("ログインしていない人（identityPool）は deleteAccount を呼べない", async () => {
    await signOut().catch(() => undefined);
    await expect(callDeleteAccount("identityPool")).rejects.toBeTruthy();
  });
});

// ---------------------------------------------------------------
// 2・3. 本人のデータが消え、ほかの人のデータは残る
// ---------------------------------------------------------------

describe("退会：本人のデータと Cognito の利用者が消え、ほかの人のデータは残る", () => {
  let target: DisposableUser;
  let other: TestUser;
  let targetData: Seeded;
  let otherData: Seeded;

  beforeAll(async () => {
    target = await newUser("del");
    /*
      別の利用者は、退会のテスト専用の名前で共有の作り方（ensureTestUser）を使う。
      この利用者は退会させないので、使い捨てにしなくてよい。データは afterAll で消す
    */
    other = await ensureTestUser("delete-other");
    targetData = await seedUserData(target.sub);
    otherData = await seedUserData(other.sub);

    await loginAs(target);
    await callDeleteAccount();
  }, 120_000);

  it("本人の ExamSession・Attempt・AnswerHistory・Rating・PassPurchase・StudyDiary・AWS AI の記録3つ・Entitlement・UserSettings・UserStats が消える", async () => {
    expect(targetData.owned.length).toBe(12);
    expect(await remaining(targetData)).toEqual([]);
  });

  it("Report は残り、userId が本人と結びつかない値に置き換わる", async () => {
    await expectReportAnonymized(targetData.reportId, target.sub);
  });

  it("Cognito の利用者が無くなり（AdminGetUser が UserNotFound）、もうログインできない", async () => {
    expect(await cognitoUserExists(target.username)).toBe(false);
    await signOut().catch(() => undefined);
    await expect(signIn({ username: target.email, password: target.password })).rejects.toBeTruthy();
  });

  it("別の利用者のデータは1件も消えず、Report の userId もそのまま", async () => {
    expect(await remaining(otherData)).toHaveLength(otherData.owned.length);
    expect((await read("Report", otherData.reportId))?.userId).toBe(other.sub);
    // 別の利用者はログインできる（Cognito から消えていない）
    await loginAs(other);
    await signOut();
  });
});

// ---------------------------------------------------------------
// 4. 冪等性
// ---------------------------------------------------------------

describe("冪等性：途中まで消えた状態から呼んでも、残りが消える", () => {
  let user: DisposableUser;
  let data: Seeded;

  beforeAll(async () => {
    user = await newUser("del-retry");
    /*
      「前回の退会が途中で失敗した」状態を作る：ExamSession・Attempt・Entitlement・UserSettings などは
      もう消えていて、AnswerHistory・Rating・UserStats・Report だけが残り、Cognito の利用者も残っている
    */
    data = await seedUserData(user.sub, ["AnswerHistory", "Rating", "UserStats", "Report"]);
    await loginAs(user);
  }, 60_000);

  it("消す対象の一部が無くても成功し、残っていたデータと Cognito の利用者が消える", async () => {
    await callDeleteAccount();
    expect(data.owned.length).toBe(3);
    expect(await remaining(data)).toEqual([]);
    await expectReportAnonymized(data.reportId, user.sub);
    expect(await cognitoUserExists(user.username)).toBe(false);
  });

  it("Cognito の利用者が消えたあとに、まだ有効な古いトークンでもう一度呼んでも成功し、何も作り直されない", async () => {
    /*
      Cognito の利用者を消しても、すでに発行されたトークン（ログインの証明書。1時間ほど有効）は
      AppSync ではしばらく通ります（AppSync はトークンの署名と期限だけを見て、Cognito に問い合わせないため）。
      「利用者を消す」の手前で失敗したあとの再実行や、ボタンの2回押しと同じ状況なので、
      Lambda は「もう消えている」を成功として扱うはず（05-operations.md 5章の 5）
    */
    await callDeleteAccount();
    expect(await remaining(data)).toEqual([]);
    for (const table of ["Entitlement", "UserSettings", "UserStats"] as const) {
      expect(await read(table, user.sub)).toBeUndefined();
    }
    await expectReportAnonymized(data.reportId, user.sub);
  });
});
