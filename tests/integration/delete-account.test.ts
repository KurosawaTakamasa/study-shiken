/*
  ================================================================
  退会（deleteAccount）のテスト（sandbox の本物のバックエンドと、Stripe のテストモードで行う）── npm run test:authz
  ================================================================
  docs/spec/05-operations.md 5章と、08-roadmap.md の M6 の完了条件
  「退会で本人のデータと Cognito ユーザーが消える（テスト）」を確かめます。

    1. ゲスト（ログインしていない人）は deleteAccount を呼べない
    2. 退会すると、本人のデータ（ExamSession・Attempt・AnswerHistory・Entitlement・UserSettings・UserStats・
       Rating・PassPurchase）が消え、Report は本人と結びつかない userId に置き換わり、Cognito の利用者が無くなる
    3. 別の利用者のデータは消えない
    4. 冪等性（べきとうせい＝同じ操作を何回くり返しても、結果が1回目と同じになる性質）：
       途中まで消えた状態から呼んでも成功し、残りが消える。Cognito の利用者が消えたあとに、
       まだ有効な古いトークンでもう一度呼んでも成功し、何も作り直されない
    5. Stripe：月額プランを契約中の利用者が退会すると、その Customer の続いている subscription が
       （Entitlement に記録していないものも含めて）全部すぐに解約（canceled）され、開いている
       Checkout Session（支払いの途中の画面）も閉じられる（expired）。Customer の metadata に
       kamokub_deleted_at が付き、Customer そのものは売上の記録のため残る

  ■ 使い捨ての利用者
    退会させた利用者は元に戻せません。ほかのテストと共有している利用者（ensureTestUser の "a"・"p" など）を
    使うと、ほかのテストが動かなくなるので、このテストでは毎回新しい利用者を作ります（createDisposableUser）。
    テストが途中で失敗しても残らないように、afterAll で利用者・データ・Stripe の Customer を必ず片付けます。

  ■ データの入れ方
    本人のデータは、画面の API ではなく DynamoDB に直接入れます（adminDdb）。
    受験の API（startSession → submitAttempt）で作ると時間がかかり、また Rating・Report などはまだ作る API がないためです。
    退会の Lambda は「userId の索引」や「id ＝ sub」で本人のデータを探すので、同じ形で入れておけば、
    API で作ったデータと同じように消えるはずです。

  ■ API の呼び方
    deleteAccount は、generateClient の client.mutations.deleteAccount ではなく、GraphQL の文字列で呼びます
    （client.graphql）。Lambda の返り値の JSON（a.json）と、エラーのときの errors を、Amplify の加工を通さずに
    そのまま見たいためです（エラーの内容をテストの失敗の表示に出すため。callDeleteAccount を参照）。

  ■ 秘密の値の扱い
    Stripe の秘密鍵は、billing.test.ts と同じく sandbox に登録したもの（SSM）を、このテストの中でだけ読みます。
    画面やログには出しません。
*/

import { randomUUID } from "node:crypto";

import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { findSandboxScope, getSecret } from "../../scripts/lib/amplify-secrets";
import { PLAN_LOOKUP_KEYS, STRIPE_API_VERSION } from "../../shared/billing";

import {
  adminDdb,
  cognitoUserExists,
  createDisposableUser,
  deleteDisposableUser,
  ensureTestUser,
  sandboxOutputs,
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
  // 処理済みの Stripe の通知（sandbox の Webhook が処理し終えたかを確かめるために読むだけ。waitDelivered）
  "ProcessedStripeEvent",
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
    // 退会のテストが失敗して残った場合や、Webhook が Entitlement を作り直した場合に備えて、id ＝ sub の項目も消す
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
  // 1人1件のデータ（id ＝ sub）。Entitlement は stripeCustomerId なし（Stripe を使わない退会）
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

  it("本人の ExamSession・Attempt・AnswerHistory・Rating・PassPurchase・Entitlement・UserSettings・UserStats が消える", async () => {
    expect(targetData.owned.length).toBe(8);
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

// ---------------------------------------------------------------
// 5. Stripe の月額プランの解約と、支払いの途中の画面（Checkout Session）の後始末
// ---------------------------------------------------------------

describe("退会：続いている subscription が全部すぐに解約され、開いている Checkout Session も閉じられる（Stripe のテストモード）", () => {
  let stripe: Stripe;
  let user: DisposableUser;
  let customer: Stripe.Customer;
  /*
    同じ Customer に subscription を2つ作る。Entitlement に記録されるのは1つだけ（Webhook が選んだもの）なので、
    「Entitlement に記録していない subscription も解約されるか」を確かめられる。
    （2つ目は、二重に申し込んでしまった場合や、記録が遅れた場合を想定している）
  */
  let recorded: Stripe.Subscription; //   Entitlement に記録された subscription
  let unrecorded: Stripe.Subscription; // Entitlement に記録されていない subscription
  let openSession: Stripe.Checkout.Session; // 退会の時点で開いている（支払いの途中の）Checkout Session
  let deletedAt: number; // 退会した時刻（秒。Stripe の時刻の単位に合わせる）

  /** 条件を満たすまで、2秒おきに Entitlement を読む（Stripe の通知が届くのを待つ） */
  async function waitForEnt(ok: (e: Record<string, unknown> | undefined) => boolean, timeoutMs = 90_000) {
    const until = Date.now() + timeoutMs;
    for (;;) {
      const e = await read("Entitlement", user.sub);
      if (ok(e)) return e;
      if (Date.now() > until) throw new Error(`待ちきれませんでした（今の Entitlement：${JSON.stringify(e)}）`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  /**
   * 指定した種類の通知（イベント）を、sandbox の Webhook が処理し終えるまで待つ。
   *
   * sandbox の Webhook は、通知を正常に処理し終えたときだけ、その通知の ID を ProcessedStripeEvent に記録します
   * （失敗したときは記録せずに 500 を返し、Stripe が送り直す。stripe-webhook/handler.ts の手順4）。
   * そこで「記録がある＝sandbox の Webhook が 200 を返した」と判断します。
   *
   * ■ Stripe の pending_webhooks（まだ届けていない数）を使わない理由（2026-11-11 に変更）
   *   pending_webhooks は、Stripe のアカウントに登録した「すべての」Webhook について数えます。
   *   sandbox・dev・main（本番）の Webhook は、同じテストモードのアカウントにあるので、
   *   sandbox のテストの通知はほかの環境の Webhook にも届きます。ほかの環境は、この利用者を知らないので
   *   500 を返し、Stripe が送り直し続けるため、いつまでも 0 になりませんでした。
   *   このテストが確かめたいのは sandbox の Webhook の動きなので、sandbox の記録だけを見ます。
   *
   * @param type 通知の種類（例："customer.subscription.created"）
   * @param objectIds 通知の対象（subscription の ID など）。全部について処理し終えるまで待つ
   * @param since この時刻（秒）以降の通知だけを見る
   * @returns 期限までに全部処理し終えたら true
   */
  async function waitDelivered(type: string, objectIds: string[], since: number, timeoutMs = 90_000) {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
      const events = await stripe.events.list({ type, created: { gte: since - 5 }, limit: 100 });
      let done = true;
      for (const id of objectIds) {
        const matching = events.data.filter((e) => (e.data.object as { id?: string }).id === id);
        // その対象の通知が1つ以上あり、どれかを sandbox の Webhook が処理し終えていれば「届いた」とする
        let processed = false;
        for (const e of matching) {
          const res = await ddb.send(
            new GetCommand({ TableName: T.ProcessedStripeEvent, Key: { eventId: e.id }, ConsistentRead: true }),
          );
          if (res.Item) processed = true;
        }
        if (!processed) done = false;
      }
      if (done) return true;
      await new Promise((r) => setTimeout(r, 3000));
    }
    return false;
  }

  beforeAll(async () => {
    const out = sandboxOutputs();
    const scope = await findSandboxScope(out.auth.aws_region);
    const key = await getSecret(scope, "STRIPE_SECRET_KEY");
    // 本番の鍵で動かさない（CLAUDE.md の「絶対に守るルール」4）。鍵の値そのものはログに出さない
    if (!key?.startsWith("sk_test_") && !key?.startsWith("rk_test_")) throw new Error("テストモードの鍵ではありません");
    stripe = new Stripe(key, { apiVersion: STRIPE_API_VERSION });

    user = await newUser("del-stripe");
    const startedAt = Math.floor(Date.now() / 1000);
    // 本番では createCheckoutSession が作るのと同じ形の Customer（metadata に sub）を作る
    customer = await stripe.customers.create({ email: user.email, metadata: { sub: user.sub } });
    // pm_card_visa ＝ Stripe が用意しているテスト用のカード（支払いが必ず成功する）
    const pm = await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id });
    await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
    await put("Entitlement", { id: user.sub, userId: user.sub, stripeCustomerId: customer.id });

    const prices = await stripe.prices.list({ lookup_keys: [PLAN_LOOKUP_KEYS.monthly], active: true });
    const price = prices.data[0];
    if (!price) throw new Error("月額プランの価格がありません（npm run stripe:setup を実行してください）");
    const subA = await stripe.subscriptions.create({ customer: customer.id, items: [{ price: price.id }] });
    const subB = await stripe.subscriptions.create({ customer: customer.id, items: [{ price: price.id }] });

    /*
      2つの「作成」の通知が Webhook で処理し終わるまで待ち、そのあと Entitlement が有料になっていることを確かめる。
      待たずに退会すると、遅れて届いた通知が、消したあとの Entitlement を作り直すかもしれず、
      テストの結果が「退会の Lambda のせいか、通知の遅れのせいか」分からなくなるため。
      Webhook はどちらか1つを選んで記録するので、記録された方を recorded、もう一方を unrecorded とする
    */
    if (!(await waitDelivered("customer.subscription.created", [subA.id, subB.id], startedAt))) {
      throw new Error("subscription の作成の通知が Webhook に届き終わりませんでした");
    }
    const ent = await waitForEnt(
      (e) => e?.subscriptionStatus === "active" && (e?.subscriptionId === subA.id || e?.subscriptionId === subB.id),
    );
    [recorded, unrecorded] = ent?.subscriptionId === subA.id ? [subA, subB] : [subB, subA];

    /*
      支払いの途中の Checkout Session を1つ開いておく（本番の createCheckoutSession と同じ埋め込みフォーム "form"）。
      退会のあとにこの画面で支払いが済むと、消した利用者にお金を払わせてしまうので、退会で閉じられるはず
    */
    openSession = await stripe.checkout.sessions.create({
      ui_mode: "form",
      mode: "subscription",
      customer: customer.id,
      line_items: [{ price: price.id, quantity: 1 }],
      return_url: "https://example.com/pricing/success?session_id={CHECKOUT_SESSION_ID}",
      metadata: { sub: user.sub, plan: "monthly" },
    });

    await loginAs(user);
    deletedAt = Math.floor(Date.now() / 1000);
    await callDeleteAccount();
  }, 240_000);

  afterAll(async () => {
    /*
      テスト用のデータを Stripe のテストモードに残さない。退会がうまくいかなかったときに備えて、
      Checkout Session を閉じてから Customer を消す（Customer を消すと、付いている subscription も一緒に解約される）
    */
    if (openSession) await stripe.checkout.sessions.expire(openSession.id).catch(() => undefined);
    if (customer) await stripe.customers.del(customer.id).catch(() => undefined);
  });

  it("Entitlement に記録した subscription は、期間の終わりを待たずに、すぐ canceled になる", async () => {
    const s = await stripe.subscriptions.retrieve(recorded.id);
    expect(s.status).toBe("canceled");
  });

  it("Entitlement に記録していない subscription も、すぐ canceled になる", async () => {
    expect(unrecorded.id).not.toBe(recorded.id);
    const s = await stripe.subscriptions.retrieve(unrecorded.id);
    expect(s.status).toBe("canceled");
  });

  it("開いていた Checkout Session は閉じられる（expired）", async () => {
    const cs = await stripe.checkout.sessions.retrieve(openSession.id);
    expect(cs.status).toBe("expired");
  });

  it("Customer は消えずに残り、metadata に kamokub_deleted_at が付く", async () => {
    const c = await stripe.customers.retrieve(customer.id);
    expect("deleted" in c && c.deleted).toBeFalsy();
    if ("deleted" in c && c.deleted) return;
    expect(c.metadata.kamokub_deleted_at).toBeTruthy();
  });

  it("Entitlement と Cognito の利用者が消える", async () => {
    expect(await read("Entitlement", user.sub)).toBeUndefined();
    expect(await cognitoUserExists(user.username)).toBe(false);
  });

  it(
    "解約の通知（customer.subscription.deleted）が Webhook に届いたあとも、Entitlement は作り直されない",
    async () => {
      /*
        Webhook は、Entitlement で Customer が見つからないとき、Customer の metadata.sub で利用者を探します。
        退会のあとに届く解約の通知でそうすると、消したはずの Entitlement が作り直されてしまいます。
        2つの subscription の解約の通知が、両方とも Webhook に届き終わるのを待ってから確かめます
      */
      const delivered = await waitDelivered("customer.subscription.deleted", [recorded.id, unrecorded.id], deletedAt);
      expect(await read("Entitlement", user.sub)).toBeUndefined();
      // Webhook がエラー（500 など）を返し続けると、Stripe が何日も送り直すので、正常に受け取れていることも確かめる
      expect(delivered).toBe(true);
    },
    120_000,
  );
});
