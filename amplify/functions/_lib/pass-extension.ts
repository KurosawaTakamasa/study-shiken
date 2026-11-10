/*
  ================================================================
  3か月パックの期限を延ばす DB の処理（二重延長の防止）── docs/spec/04-billing.md 4-2-1
  ================================================================
  stripeWebhook から呼ばれます。Stripe への通信はここではせず、取り直した Checkout Session を受け取ります。
  こうして分けておくと、Stripe なしで「同時に呼ばれても二重に延びない」ことを、
  sandbox の本物の DynamoDB に対してテストできます（tests/integration/billing.test.ts）。

  ■ 同じ支払いで2回延ばさないしくみ
    次の2つの書き込みを、1つのトランザクション（全部成功するか、全部取り消されるか、のどちらかになる書き込み）で行います。
      0. 購入の記録（PassPurchase）を、Checkout Session の ID で追加する。条件：まだその ID がない
      1. Entitlement の期限を書き換える。条件：期限が、読んだときの値のまま（その間に別の購入で変わっていない）
    - 同じ通知が同時に2回届いた → 0 の条件で、片方は必ず失敗する（延びるのは1回分）
    - 別々の購入が同時に届いた → 1 の条件で片方が失敗するので、読み直してやり直す（両方の分だけ延びる）
    - 同じ項目に、同時に2つのトランザクションが書こうとすると、DynamoDB は条件を調べる前に
      「ぶつかった」（TransactionConflict）として、両方を取り消すことがある
      → これも、少し間をおいて読み直し、やり直す（やり直したときに 0 や 1 の条件で正しく判断される）

  ■ Entitlement がないときは書かない（退会との行き違いを防ぐ。04-billing.md 4-2）
    Webhook が「退会の印がない」と確かめたあと、ここで書くまでの間に、退会（deleteAccount）が
    Entitlement と PassPurchase を消すことがあります。DynamoDB の Update は「項目がなければ作る」ので、
    そのまま書くと、消したはずの Entitlement を作り直してしまいます
    （Get が空 → 期限なし（before=null）→ 条件「期限がまだない」が通ってしまう）。
    そこで、1 の条件に「Entitlement があること」（attribute_exists(id)）も加えます。
    正しい購入では、Entitlement は必ず先にあります。支払いフォームを作る createCheckoutSession が、
    フォームより先に Entitlement を作って Stripe の Customer を保存する（ensureCustomer）からです。
    Entitlement がないと分かったら、やり直さずにすぐエラーにします（Webhook は 500 を返す）。
    Stripe が送り直したときには Customer に退会の印が付いているので、Webhook がそこで見送ります。
*/

import { GetCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";

import { planPassExtension, type CheckoutSessionLike } from "../../../shared/billing";
import { ddb, tableName } from "./db";

/** ほかの処理と重なったときに、やり直す回数 */
const RETRIES = 5;

/**
 * Entitlement がないので延ばせなかったときのエラー。
 * 退会の処理と行き違ったときに起こります（ファイル先頭の「Entitlement がないときは書かない」）。
 * やり直しても Entitlement は戻ってこないので、やり直しの対象にしません。
 */
export class EntitlementMissingError extends Error {
  constructor(sub: string) {
    super(`利用者 ${sub} の Entitlement がないため、パックの期限を延ばしませんでした（退会の処理と行き違った可能性があります）`);
    this.name = "EntitlementMissingError";
  }
}

/** 延長の結果 */
export type PassExtensionResult =
  | { kind: "extended"; before: string | null; after: string }
  | { kind: "already-processed" } // 同じ支払いを、もう処理していた
  | { kind: "not-extended"; reason: string }; // 支払いが終わっていない、など

/**
 * トランザクションが取り消された理由。
 *   { conditionFailedAt: 0 か 1, itemExists } … その書き込みの条件に合わなかった。
 *       itemExists は「条件に合わなかったときの、その項目があったか」。
 *       書き込みに ReturnValuesOnConditionCheckFailure: "ALL_OLD"（条件に合わなかったら、そのときの項目を
 *       エラーに入れて返してもらう指定）を付けたときだけ、DynamoDB が項目を返すので分かる
 *   { conflict: true }             … ほかのトランザクションとぶつかった（やり直せばよい）
 *   null                           … それ以外のエラー
 */
function cancelReason(e: unknown): { conditionFailedAt: number; itemExists: boolean } | { conflict: true } | null {
  if ((e as { name?: string }).name !== "TransactionCanceledException") return null;
  const reasons = (e as { CancellationReasons?: { Code?: string; Item?: unknown }[] }).CancellationReasons ?? [];
  const i = reasons.findIndex((r) => r.Code === "ConditionalCheckFailed");
  if (i >= 0) return { conditionFailedAt: i, itemExists: reasons[i].Item !== undefined };
  if (reasons.some((r) => r.Code === "TransactionConflict")) return { conflict: true };
  return null;
}

/**
 * やり直す前に少し待つ。待つ時間を少しずつ長くし、ばらつき（乱数）も入れる。
 * ぶつかった2つの処理が、同じ時間だけ待って、またぶつかるのを避けるため。
 */
function backoff(attempt: number): Promise<void> {
  const ms = 50 * 2 ** attempt + Math.random() * 100;
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * 3か月パックの期限を延ばす。
 *
 * @param input.sub 利用者の sub
 * @param input.customerId Stripe の Customer の ID
 * @param input.session Stripe から取り直した Checkout Session（支払い済みかを確かめるのに使う）
 * @param input.paidAt 支払い時刻（通知の created）
 * @returns 延長の結果
 * @throws 別の購入と重なってやり直しても書けなかったとき（Webhook は 500 を返し、Stripe の送り直しに任せる）
 * @throws EntitlementMissingError Entitlement がないとき（退会と行き違った。やり直さずにすぐ投げる）
 */
export async function extendPassOnce(input: {
  sub: string;
  customerId: string;
  session: CheckoutSessionLike;
  paidAt: Date;
}): Promise<PassExtensionResult> {
  const { sub, customerId, session, paidAt } = input;

  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    // 今の期限を読む（強い整合性で読む：直前に書かれた値を、確実に読むため）
    const res = await ddb.send(
      new GetCommand({ TableName: tableName("TABLE_ENTITLEMENT"), Key: { id: sub }, ConsistentRead: true }),
    );
    // Entitlement がない＝退会で消された（正しい購入なら必ずある）。書くと作り直してしまうので、ここで止める
    if (!res.Item) throw new EntitlementMissingError(sub);
    const before = (res.Item.passExpiresAt as string | undefined) ?? null;

    const plan = planPassExtension(session, before, paidAt);
    if (!plan.ok) return { kind: "not-extended", reason: plan.reason };

    const now = new Date().toISOString();
    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: tableName("TABLE_PASS_PURCHASE"),
                Item: {
                  id: session.id,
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
                /*
                  条件は2つ。両方を満たすときだけ書く。
                    - attribute_exists(id) … Entitlement がまだある（読んだあとに退会で消されていない）
                    - 読んだときに期限がなかったなら「まだない」、あったなら「同じ値のまま」
                */
                ConditionExpression:
                  "attribute_exists(id) AND " +
                  (before === null ? "attribute_not_exists(passExpiresAt)" : "passExpiresAt = :before"),
                // 条件に合わなかったときに、そのときの項目を返してもらう（「ない」のか「期限が変わった」のかを見分けるため）
                ReturnValuesOnConditionCheckFailure: "ALL_OLD",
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
      return { kind: "extended", before, after: plan.newExpiresAt };
    } catch (e) {
      const reason = cancelReason(e);
      if (reason && "conditionFailedAt" in reason && reason.conditionFailedAt === 0) return { kind: "already-processed" };
      // Entitlement の条件に合わず、項目もなかった＝読んだあとに退会で消された。やり直さずにすぐ投げる
      if (reason && "conditionFailedAt" in reason && reason.conditionFailedAt === 1 && !reason.itemExists) {
        throw new EntitlementMissingError(sub);
      }
      const retryable =
        reason !== null && ("conflict" in reason || reason.conditionFailedAt === 1); // ぶつかった・別の購入で期限が変わった
      if (retryable && attempt < RETRIES) {
        await backoff(attempt);
        continue; // 読み直してやり直す
      }
      throw e;
    }
  }
  throw new Error("パックの延長が、ほかの処理と重なり続けて書けませんでした");
}
