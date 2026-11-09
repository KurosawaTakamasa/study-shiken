/*
  ================================================================
  課金のテスト（sandbox の本物のバックエンドと、Stripe のテストモードで行う）── npm run test:authz
  ================================================================
  docs/spec/04-billing.md 5章と、08-roadmap.md の M4 の完了条件のうち、次のものを確かめます。

    1. Webhook：署名なし・不正な署名は 400 で断り、何もしない
    2. 3か月パック：同じ支払いの処理が同時に3回走っても、90日分しか延びない。
       別々の2つの支払いが同時に処理されたら、180日延びる（sandbox の DynamoDB で確認）
    3. 月額プラン：申し込むと有料、解約すると無料に戻る（Stripe から本物の通知が届く）
       通知の順番が入れ替わっても（解約のあとに「作成」の通知が届いても）、Stripe の今の状態のまま。
       同じ通知が2回届いても、2回目は「処理済み」
    4. 期間末の解約：テスト用の時計（Test Clock ＝ Stripe の中だけで時間を進められる時計）で
       期間の終わりまで進めると、無料に戻る

  ■ 秘密の値の扱い
    Stripe の秘密鍵と Webhook の署名シークレットは、sandbox に登録したもの（SSM）を、このテストの中でだけ読みます。
    画面やログには出しません。テストに使う Stripe の Customer には、テスト用の利用者（kamokub-test-billing、kamokub-test-billing-clock）の sub を付けます。
*/

import { randomUUID } from "node:crypto";

import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { STRIPE_API_VERSION } from "../../shared/billing";
import { isPremium } from "../../shared/entitlement";
import { findSandboxScope, getSecret } from "../../scripts/lib/amplify-secrets";

import { adminDdb, ensureTestUser, sandboxOutputs, type TestUser } from "./test-users";

const outputs = sandboxOutputs();
const tables = outputs.custom.tables;
const webhookUrl = (outputs.custom as { stripeWebhookUrl?: string }).stripeWebhookUrl ?? "";

/*
  パックの延長の関数（amplify/functions/_lib/pass-extension.ts）を、このテストから直接呼ぶための準備。
  あの関数はテーブル名を環境変数（TABLE_〜）から読むので、sandbox のテーブル名を入れておく。
*/
process.env.AWS_REGION = outputs.auth.aws_region;
process.env.TABLE_ENTITLEMENT = tables.Entitlement;
process.env.TABLE_PASS_PURCHASE = tables.PassPurchase ?? "";
const { extendPassOnce } = await import("../../amplify/functions/_lib/pass-extension");

let stripe: Stripe;
let webhookSecret: string;
let user: TestUser; //      パックのテスト・月額のテストで使う利用者
let clockUser: TestUser; // 時計のテストで使う利用者（前のテストの通知が遅れて届いても混ざらないように、分ける）
const { ddb } = adminDdb();
const clocks: string[] = []; // 最後に消すテスト用の時計

/** 1日（ミリ秒） */
const DAY = 24 * 60 * 60 * 1000;

/** テスト用の利用者の Entitlement を読む */
async function readEnt(u: TestUser = user) {
  const res = await ddb.send(new GetCommand({ TableName: tables.Entitlement, Key: { id: u.sub }, ConsistentRead: true }));
  return res.Item as Record<string, string | boolean | null> | undefined;
}

/** 条件を満たすまで、2秒おきに Entitlement を読む（Stripe の通知が届くのを待つ） */
async function waitForEnt(
  ok: (e: Record<string, unknown> | undefined) => boolean,
  timeoutMs = 90_000,
  u: TestUser = user,
) {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const e = await readEnt(u);
    if (ok(e)) return e;
    if (Date.now() > until) throw new Error(`待ちきれませんでした（今の Entitlement：${JSON.stringify(e)}）`);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

/** 署名つきの通知を Webhook に送る */
async function postSigned(event: object, secret = webhookSecret) {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  const res = await fetch(webhookUrl, { method: "POST", body: payload, headers: { "stripe-signature": header } });
  return { status: res.status, text: await res.text() };
}

/** テスト用の通知（サブスクリプションの通知の形）を作る */
function subscriptionEvent(type: string, subscriptionId: string, customerId: string) {
  return {
    id: `evt_itest_${randomUUID()}`,
    object: "event",
    api_version: STRIPE_API_VERSION,
    type,
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    pending_webhooks: 0,
    request: { id: null, idempotency_key: null },
    data: { object: { id: subscriptionId, object: "subscription", customer: customerId } },
  };
}

/** テスト用の Customer を作り、テスト用のカードを付ける */
async function makeCustomer(u: TestUser, testClock?: string) {
  const customer = await stripe.customers.create({
    email: u.email,
    metadata: { sub: u.sub },
    ...(testClock ? { test_clock: testClock } : {}),
  });
  // pm_card_visa ＝ Stripe が用意しているテスト用のカード（支払いが必ず成功する）
  const pm = await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
  // Webhook が「この Customer はだれか」を索引で探せるように、Entitlement にも保存しておく（本番では createCheckoutSession がする）
  await ddb.send(
    new PutCommand({
      TableName: tables.Entitlement,
      Item: { id: u.sub, userId: u.sub, stripeCustomerId: customer.id, __typename: "Entitlement" },
    }),
  );
  return customer;
}

/** 月額プランの価格 */
async function monthlyPrice() {
  const prices = await stripe.prices.list({ lookup_keys: ["monthly_500"], active: true });
  if (!prices.data[0]) throw new Error("月額プランの価格がありません（npm run stripe:setup を実行してください）");
  return prices.data[0].id;
}

beforeAll(async () => {
  const scope = await findSandboxScope(outputs.auth.aws_region);
  const key = await getSecret(scope, "STRIPE_SECRET_KEY");
  const secret = await getSecret(scope, "STRIPE_WEBHOOK_SECRET");
  if (!key?.startsWith("sk_test_") && !key?.startsWith("rk_test_")) throw new Error("テストモードの鍵ではありません");
  if (!secret?.startsWith("whsec_")) throw new Error("Webhook の署名シークレットがありません");
  if (!webhookUrl) throw new Error("amplify_outputs.json に stripeWebhookUrl がありません");
  stripe = new Stripe(key, { apiVersion: STRIPE_API_VERSION });
  webhookSecret = secret;
  [user, clockUser] = await Promise.all([ensureTestUser("billing"), ensureTestUser("billing-clock")]);
}, 60_000);

afterAll(async () => {
  // テスト用の時計を消す（時計に付いた Customer とサブスクリプションも一緒に消える）
  for (const id of clocks) await stripe.testHelpers.testClocks.del(id).catch(() => undefined);
  for (const u of [user, clockUser]) {
    await ddb.send(new DeleteCommand({ TableName: tables.Entitlement, Key: { id: u.sub } }));
  }
});

describe("Webhook の署名", () => {
  it("署名なし・不正な署名の通知は 400 で断られる", async () => {
    const event = subscriptionEvent("customer.subscription.updated", "sub_x", "cus_x");
    const unsigned = await fetch(webhookUrl, { method: "POST", body: JSON.stringify(event) });
    expect(unsigned.status).toBe(400);
    const wrong = await postSigned(event, "whsec_wrong_secret");
    expect(wrong.status).toBe(400);
  });
});

describe("3か月パックの二重延長の防止（sandbox の DynamoDB）", () => {
  const run = randomUUID().slice(0, 8);
  const paid = (id: string) => ({ id, mode: "payment", payment_status: "paid" });
  const sessionIds = [`cs_itest_${run}_a`, `cs_itest_${run}_b`, `cs_itest_${run}_c`];

  beforeAll(async () => {
    // 期限のない状態から始める
    await ddb.send(
      new PutCommand({
        TableName: tables.Entitlement,
        Item: { id: user.sub, userId: user.sub, stripeCustomerId: "cus_itest", __typename: "Entitlement" },
      }),
    );
  });

  afterAll(async () => {
    for (const id of sessionIds) await ddb.send(new DeleteCommand({ TableName: tables.PassPurchase, Key: { id } }));
  });

  it("同じ支払いの処理が同時に3回走っても、90日分しか延びない", async () => {
    const paidAt = new Date();
    const input = { sub: user.sub, customerId: "cus_itest", session: paid(sessionIds[0]), paidAt };
    const results = await Promise.all([extendPassOnce(input), extendPassOnce(input), extendPassOnce(input)]);

    expect(results.filter((r) => r.kind === "extended")).toHaveLength(1);
    expect(results.filter((r) => r.kind === "already-processed")).toHaveLength(2);
    const ent = await readEnt();
    expect(ent?.passExpiresAt).toBe(new Date(paidAt.getTime() + 90 * DAY).toISOString());
  });

  it("別々の2つの支払いが同時に処理されたら、両方の分（180日）延びる", async () => {
    const before = (await readEnt())?.passExpiresAt as string;
    const paidAt = new Date();
    const results = await Promise.all([
      extendPassOnce({ sub: user.sub, customerId: "cus_itest", session: paid(sessionIds[1]), paidAt }),
      extendPassOnce({ sub: user.sub, customerId: "cus_itest", session: paid(sessionIds[2]), paidAt }),
    ]);

    expect(results.every((r) => r.kind === "extended")).toBe(true);
    const ent = await readEnt();
    // 期限内の追加購入なので、今の期限から 90日 × 2
    expect(ent?.passExpiresAt).toBe(new Date(Date.parse(before) + 180 * DAY).toISOString());
  });

  it("支払いが終わっていない手続きでは延ばさない", async () => {
    const r = await extendPassOnce({
      sub: user.sub,
      customerId: "cus_itest",
      session: { id: `cs_itest_${run}_unpaid`, mode: "payment", payment_status: "unpaid" },
      paidAt: new Date(),
    });
    expect(r.kind).toBe("not-extended");
  });
});

describe("月額プラン（Stripe から本物の通知が届く）", () => {
  it(
    "申し込むと有料。解約すると無料に戻り、そのあと古い通知が届いても、同じ通知が2回届いても、解約のまま",
    async () => {
      const customer = await makeCustomer(user);
      const sub = await stripe.subscriptions.create({ customer: customer.id, items: [{ price: await monthlyPrice() }] });

      // Stripe の通知（customer.subscription.created など）が届いて、有料になる
      const active = await waitForEnt((e) => e?.subscriptionStatus === "active");
      expect(isPremium(active as never, new Date())).toBe(true);
      expect(active?.subscriptionId).toBe(sub.id);

      // すぐに解約する → 通知（customer.subscription.deleted）が届いて、無料に戻る
      await stripe.subscriptions.cancel(sub.id);
      const canceled = await waitForEnt((e) => e?.subscriptionStatus === "canceled");
      expect(isPremium(canceled as never, new Date())).toBe(false);

      // 順番の入れ替え：解約のあとに「作成」の通知が届いても、Stripe から取り直すので解約のまま
      const late = subscriptionEvent("customer.subscription.created", sub.id, customer.id);
      expect((await postSigned(late)).status).toBe(200);
      expect((await readEnt())?.subscriptionStatus).toBe("canceled");

      // 同じ通知がもう一度届いても、2回目は「処理済み」で何もしない
      const again = await postSigned(late);
      expect(again.status).toBe(200);
      expect(again.text).toContain("処理済み");
    },
    180_000,
  );
});

describe("期間末の解約（テスト用の時計）", () => {
  it(
    "解約を予約すると期間末まで有料で、時計を期間の終わりより先に進めると無料に戻る",
    async () => {
      const clock = await stripe.testHelpers.testClocks.create({ frozen_time: Math.floor(Date.now() / 1000) });
      clocks.push(clock.id);
      const customer = await makeCustomer(clockUser, clock.id);
      const sub = await stripe.subscriptions.create({ customer: customer.id, items: [{ price: await monthlyPrice() }] });
      await waitForEnt((e) => e?.subscriptionStatus === "active" && e?.subscriptionId === sub.id, 90_000, clockUser);

      // 期間末の解約を予約する（Customer Portal で「解約」を押したときと同じ）
      await stripe.subscriptions.update(sub.id, { cancel_at_period_end: true });
      const reserved = await waitForEnt((e) => e?.cancelAtPeriodEnd === true, 90_000, clockUser);
      expect(reserved?.subscriptionStatus).toBe("active"); // 期間末までは使える

      // 時計を、期間の終わりより2日先まで進める
      const periodEnd = sub.items.data[0].current_period_end;
      await stripe.testHelpers.testClocks.advance(clock.id, { frozen_time: periodEnd + 2 * 24 * 60 * 60 });
      const ended = await waitForEnt((e) => e?.subscriptionStatus === "canceled", 150_000, clockUser);
      expect(isPremium(ended as never, new Date((periodEnd + 1) * 1000))).toBe(false);
    },
    240_000,
  );
});
