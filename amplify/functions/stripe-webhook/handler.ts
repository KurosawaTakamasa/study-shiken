/*
  ================================================================
  Lambda stripeWebhook：Stripe からの通知（Webhook）を受けて、権利（Entitlement）を更新する
  ================================================================
  だれが呼ぶか：Stripe（インターネットから、この Lambda の URL〈Function URL〉に直接送ってくる）
  受け取るもの：通知（HTTP の本文）と、署名（stripe-signature という見出し）
  返すもの：HTTP の状態コード（200＝受け取った、400＝署名が正しくない、500＝失敗したので送り直してほしい）

  docs/spec/04-billing.md 4-2 の手順：
    1. 署名を確かめる。正しくなければ 400 を返して何もしない
       （URL はだれでも呼べるので、Stripe 以外が送ってきた偽の「支払い完了」を信じないため）
    2. 処理済みの通知（ProcessedStripeEvent にある）なら、何もせずに 200
    3. 通知の種類ごとに、することを決める（shared/billing.ts の decideAction）
         サブスクリプション → Stripe から今の状態を取り直して書く（通知の順番が入れ替わっても正しくなる）
         3か月パック       → 二重に延ばさない工夫をして、期限を延ばす（4-2-1）
    4. 処理した通知を記録して 200。途中で失敗したら記録せずに 500（Stripe が時間をおいて送り直す）

  ■ 冪等性（べきとうせい）
    同じ処理を何回やっても結果が同じになること。Stripe は同じ通知を2回以上送ることがあるので、
    この Lambda は「同じ通知が何回届いても、結果が変わらない」ように作っています。
*/

import { GetCommand, PutCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from "aws-lambda";
import type Stripe from "stripe";

import { decideAction, pickSubscription, planPassExtension, subscriptionFields } from "../../../shared/billing";
import { ddb, tableName } from "../_lib/db";
import { findEntitlementByCustomer, updateEntitlement, type EntitlementItem } from "../_lib/entitlement-db";
import { stripe } from "../_lib/stripe";

/** 処理済みの通知の記録を残す日数（それより古い通知が送り直されることはない。02-data-model.md） */
const PROCESSED_TTL_DAYS = 30;
/** パックの延長で、別の購入の処理と重なったときに、やり直す回数 */
const PASS_RETRIES = 3;

/** HTTP の返事を作る */
function reply(statusCode: number, message: string): LambdaFunctionURLResult {
  return { statusCode, headers: { "content-type": "text/plain; charset=utf-8" }, body: message };
}

/**
 * Stripe の Customer が、このアプリのどの利用者（sub）かを調べる。
 *
 * まず Entitlement の索引（stripeCustomerId）で探し、なければ Customer の印（metadata.sub）を見ます。
 * Customer は createCheckoutSession が作り、そのときに sub を印として付けています。
 */
async function subOfCustomer(customerId: string): Promise<{ sub: string; ent: EntitlementItem | null }> {
  const ent = await findEntitlementByCustomer(customerId);
  if (ent) return { sub: ent.id, ent };
  const customer = await stripe().customers.retrieve(customerId);
  const sub = "deleted" in customer && customer.deleted ? undefined : customer.metadata?.sub;
  if (!sub) throw new Error(`Customer ${customerId} がどの利用者のものか分かりません`);
  return { sub, ent: null };
}

/**
 * 月額プラン：その人のサブスクリプションを Stripe から取り直して、Entitlement に書く。
 * 通知の中身は使わないので、通知の順番が入れ替わっても、最後には Stripe の今の状態になります。
 */
async function syncSubscription(customerId: string): Promise<void> {
  const { sub } = await subOfCustomer(customerId);
  // status: "all" ＝ 解約済みのものも含めて、すべて取る（反映するものは pickSubscription で選ぶ）
  const subs = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  const fields = subscriptionFields(pickSubscription(subs.data));
  await updateEntitlement(sub, { ...fields, stripeCustomerId: customerId });
  console.log(`月額プランを反映しました（状態：${fields.subscriptionStatus ?? "なし"}）`);
}

/** トランザクションが「条件に合わない」で取り消されたとき、どの書き込みの条件で失敗したか */
function cancelledAt(e: unknown): number | null {
  if ((e as { name?: string }).name !== "TransactionCanceledException") return null;
  const reasons = (e as { CancellationReasons?: { Code?: string }[] }).CancellationReasons ?? [];
  const i = reasons.findIndex((r) => r.Code === "ConditionalCheckFailed");
  return i >= 0 ? i : null;
}

/**
 * 3か月パック：期限を延ばす（04-billing.md 4-2-1）。
 *
 * 同じ支払いで2回延ばさないために、次の2つの書き込みを1つのトランザクション
 * （全部成功するか、全部取り消されるか、のどちらかになる書き込み）にしています。
 *   0. 購入の記録（PassPurchase）を、Checkout Session の ID で追加する。条件：まだその ID がない
 *   1. Entitlement の期限を書き換える。条件：期限が、読んだときの値のまま（その間に別の購入で変わっていない）
 * 同じ通知が同時に2回届いても、0 の条件で片方は必ず失敗するので、延びるのは1回分だけです。
 */
async function extendPassOnce(customerId: string, sessionId: string, paidAt: Date): Promise<void> {
  // 通知の中身ではなく、Stripe から取り直した Checkout Session で、支払い済みかを確かめる
  const session = await stripe().checkout.sessions.retrieve(sessionId);

  for (let attempt = 1; attempt <= PASS_RETRIES; attempt++) {
    const { sub, ent } = await subOfCustomer(customerId);
    const before = ent?.passExpiresAt ?? null;
    const plan = planPassExtension(session, before, paidAt);
    if (!plan.ok) {
      console.log(`パックを延ばしませんでした：${plan.reason}`);
      return;
    }

    const now = new Date().toISOString();
    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: tableName("TABLE_PASS_PURCHASE"),
                Item: {
                  id: sessionId,
                  userId: sub,
                  stripeCustomerId: customerId,
                  paidAt: paidAt.toISOString(),
                  expiresBefore: before,
                  expiresAfter: plan.newExpiresAt,
                  createdAt: now,
                  updatedAt: now,
                  __typename: "PassPurchase",
                },
                ConditionExpression: "attribute_not_exists(id)",
              },
            },
            {
              Update: {
                TableName: tableName("TABLE_ENTITLEMENT"),
                Key: { id: sub },
                UpdateExpression:
                  "SET passExpiresAt = :after, stripeCustomerId = :c, userId = :sub, updatedAt = :now, " +
                  "createdAt = if_not_exists(createdAt, :now), #tn = if_not_exists(#tn, :tn)",
                // 読んだときに期限がなかったなら「まだない」、あったなら「同じ値のまま」を条件にする
                ConditionExpression: before === null ? "attribute_not_exists(passExpiresAt)" : "passExpiresAt = :before",
                ExpressionAttributeNames: { "#tn": "__typename" },
                ExpressionAttributeValues: {
                  ":after": plan.newExpiresAt,
                  ":c": customerId,
                  ":sub": sub,
                  ":now": now,
                  ":tn": "Entitlement",
                  ...(before === null ? {} : { ":before": before }),
                },
              },
            },
          ],
        }),
      );
      console.log(`3か月パックの期限を延ばしました（${before ?? "なし"} → ${plan.newExpiresAt}）`);
      return;
    } catch (e) {
      const at = cancelledAt(e);
      if (at === 0) {
        console.log("この支払いは処理済みです（同じ通知が重なって届いた）");
        return;
      }
      if (at === 1 && attempt < PASS_RETRIES) {
        console.log("別の購入の処理と重なったので、読み直してやり直します");
        continue;
      }
      throw e;
    }
  }
}

/**
 * Lambda の入口。Function URL から呼ばれたときの event（HTTP の要求）を受け取る。
 */
export const handler = async (event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> => {
  if (event.requestContext.http.method !== "POST") return reply(405, "POST だけを受け付けます");

  // 1. 署名を確かめる。署名の計算には、届いたままの本文（文字の並び）が必要なので、手を加えずに使う
  const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body) : "";
  const signature = event.headers["stripe-signature"];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return reply(500, "署名シークレットが設定されていません");
  let stripeEvent: Stripe.Event;
  try {
    if (!signature) throw new Error("署名がありません");
    stripeEvent = stripe().webhooks.constructEvent(raw, signature, secret);
  } catch (e) {
    // 偽の通知かもしれないので、何もしない（理由だけを記録。本文は記録しない）
    console.warn(`署名を確かめられませんでした：${(e as Error).message}`);
    return reply(400, "署名が正しくありません");
  }

  console.log(`通知を受け取りました：${stripeEvent.type}（${stripeEvent.id}）`);

  // 2. 処理済みなら何もしない
  const processedTable = tableName("TABLE_PROCESSED_STRIPE_EVENT");
  const done = await ddb.send(new GetCommand({ TableName: processedTable, Key: { eventId: stripeEvent.id } }));
  if (done.Item) return reply(200, "処理済みです");

  try {
    // 3. 通知の種類ごとの処理
    const action = decideAction(stripeEvent);
    switch (action.kind) {
      case "sync-subscription":
        await syncSubscription(action.customerId);
        break;
      case "extend-pass":
        await extendPassOnce(action.customerId, action.sessionId, action.paidAt);
        break;
      case "log-only":
        console.log(action.message);
        break;
      case "ignore":
        break;
    }

    // 4. 処理した通知を記録する（ttl を過ぎると、DynamoDB が自動で消す。TTL の設定は M6）
    const now = new Date();
    await ddb.send(
      new PutCommand({
        TableName: processedTable,
        Item: {
          eventId: stripeEvent.id,
          processedAt: now.toISOString(),
          ttl: Math.floor(now.getTime() / 1000) + PROCESSED_TTL_DAYS * 24 * 60 * 60,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          __typename: "ProcessedStripeEvent",
        },
      }),
    );
    return reply(200, "受け取りました");
  } catch (e) {
    // 記録を残さずに 500 を返すと、Stripe が時間をおいて送り直してくれる
    console.error(`通知 ${stripeEvent.id} の処理に失敗しました：${(e as Error).message}`);
    return reply(500, "処理に失敗しました");
  }
};
