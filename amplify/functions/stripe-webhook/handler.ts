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
         3か月パック       → 二重に延ばさない工夫をして、期限を延ばす（4-2-1。_lib/pass-extension.ts）
         退会した人の Customer（metadata に kamokub_deleted_at）→ 権利は書かずに処理済みにする（M6 の退会）。
           ただし最後の守りとして、生きている subscription が残っていれば解約し、
           退会後に届いた3か月パックの支払いは、返金を判断できるように console.error で知らせる
    4. 処理した通知を記録して 200。途中で失敗したら記録せずに 500（Stripe が時間をおいて送り直す）

  ■ 冪等性（べきとうせい）
    同じ処理を何回やっても結果が同じになること。Stripe は同じ通知を2回以上送ることがあるので、
    この Lambda は「同じ通知が何回届いても、結果が変わらない」ように作っています。
*/

import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from "aws-lambda";
import type Stripe from "stripe";

import { isStripeResourceMissing, shouldCancelSubscription } from "../../../shared/account-deletion";
import {
  decideAction,
  isDeletedCustomer,
  liveSubscriptionIdsToCancel,
  pickSubscription,
  subscriptionFields,
} from "../../../shared/billing";
import { ddb, tableName } from "../_lib/db";
import { findEntitlementByCustomer, updateEntitlement } from "../_lib/entitlement-db";
import { extendPassOnce } from "../_lib/pass-extension";
import { stripe } from "../_lib/stripe";

/** 処理済みの通知の記録を残す日数（それより古い通知が送り直されることはない。02-data-model.md） */
const PROCESSED_TTL_DAYS = 30;

/** HTTP の返事を作る */
function reply(statusCode: number, message: string): LambdaFunctionURLResult {
  return { statusCode, headers: { "content-type": "text/plain; charset=utf-8" }, body: message };
}

/** 通知の Customer がだれのものか（または、退会した人のものか） */
type CustomerOwner =
  /** 退会した人の Customer。権利は書かない */
  | { kind: "deleted" }
  /** 今の利用者の Customer */
  | { kind: "active"; sub: string };

/**
 * Stripe の Customer が、このアプリのどの利用者（sub）かを調べる。
 *
 * まず Entitlement の索引（stripeCustomerId）で探し、なければ Customer の印（metadata.sub）を見ます。
 * Customer は createCheckoutSession が作り、そのときに sub を印として付けています。
 *
 * ■ 退会した人の Customer は「権利を書かない相手」として扱う（04-billing.md 4-2）
 *   退会（deleteAccount）は「Customer に退会の印（kamokub_deleted_at）を付ける → 月額を解約する
 *   → DB の本人のデータを消す → Cognito の利用者を消す」の順で進みます。
 *   解約すると customer.subscription.deleted などの通知が届きますが、そのときに権利を書くと、
 *   消したはずの Entitlement を作り直してしまいます（UpdateCommand は、項目がなければ作るため）。
 *   そこで、退会の印がある Customer の通知では、何も書かずに「処理済み」にします。
 *
 *   Entitlement が索引で見つかった場合も、印を確かめます（Stripe への問い合わせが1回増えますが、そうします）。
 *   印は解約より前に付けるので、解約の通知が届くのは必ず印が付いたあとです。ところが、通知が
 *   「DB のデータを消す」より先に届くと、Entitlement はまだ索引で見つかります。ここで書いてしまうと、
 *   その直後に deleteAccount が消す…はずが、書き込みと削除の順番によっては Entitlement が残ってしまいます。
 *   退会した人に権利を書く理由はないので、見つかったかどうかに関係なく、印があれば書かないのが安全です。
 *
 * @param customerId Stripe の Customer の ID
 * @returns 退会した人なら { kind: "deleted" }、そうでなければ sub と、見つかった Entitlement
 * @throws Customer がどの利用者のものか分からないとき（500 を返して、Stripe に再送してもらう）
 */
async function ownerOfCustomer(customerId: string): Promise<CustomerOwner> {
  const ent = await findEntitlementByCustomer(customerId);
  // 退会の印は通知の中身ではなく、Stripe から取り直した Customer で確かめる（今の状態を見るため）
  const customer = await stripe().customers.retrieve(customerId);
  // Stripe 側で Customer そのものが消されている場合（"deleted" が true）は、metadata がない
  const alive = "deleted" in customer && customer.deleted ? null : customer;
  if (alive && isDeletedCustomer(alive.metadata)) return { kind: "deleted" };
  if (ent) return { kind: "active", sub: ent.id };
  const sub = alive?.metadata?.sub;
  if (!sub) throw new Error(`Customer ${customerId} がどの利用者のものか分かりません`);
  return { kind: "active", sub };
}

/**
 * 退会した人の通知を、権利を書かずに見送ったことを記録する。
 * ログには Customer の ID だけを出す（メールアドレスなどの個人の情報は出さない）。
 */
function logSkippedDeleted(customerId: string): void {
  console.log(`退会した人の Customer（${customerId}）の通知なので、権利を書かずに処理済みにします`);
}

/**
 * 退会した人の Customer に、生きている subscription が残っていれば解約する（最後の守り。04-billing.md 4-2）。
 *
 * 退会（deleteAccount）は subscription をすべて解約しますが、それでも残る行き違いがありえます
 * （例：退会の処理が閉じる直前に、別のタブの支払いフォームで月額の申し込みが完了した）。
 * 残っていると、退会してログインもできない人から、毎月お金を取り続けてしまいます。
 * そこで、退会した人の subscription の通知を受けたときに Stripe から取り直して調べ、残っていれば解約します。
 * 解約したときは、開発者が気づけるように console.error で知らせます（返金するかは開発者が判断する。自動ではしない）。
 *
 * 退会の処理と同時に動くと、同じ subscription を両方が解約しようとして、片方がエラーになることがあります。
 * そのときは Stripe から取り直し、もう終わっていれば「目的は果たせた」として先へ進みます。
 * それ以外のエラーは投げて 500 にし、Stripe の送り直しで、もう一度試します。
 *
 * @param customerId 退会した人の Stripe の Customer の ID
 */
async function cancelLeftoverSubscriptions(customerId: string): Promise<void> {
  const subs = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  const ids = liveSubscriptionIdsToCancel(subs.data);
  if (ids.length === 0) return logSkippedDeleted(customerId);

  const canceled: string[] = [];
  for (const id of ids) {
    try {
      // 引数なし＝今すぐ解約・返金なし・日割りの請求なし（退会の Lambda と同じ）
      await stripe().subscriptions.cancel(id);
      canceled.push(id);
    } catch (e) {
      if (isStripeResourceMissing(e)) continue; // もうない＝解約できている
      const again = await stripe().subscriptions.retrieve(id);
      if (shouldCancelSubscription(again.status)) throw e; // まだ生きている。500 にして、送り直しでもう一度
    }
  }
  // ログには Customer と subscription の ID だけを出す（メールアドレスなどの個人の情報は出さない）
  if (canceled.length > 0) {
    console.error(
      `退会後に生きている subscription を見つけて解約しました（Customer ${customerId}、subscription ${canceled.join(", ")}）。` +
        "退会の処理との行き違いの可能性があります。返金が必要かを確認してください",
    );
  }
}

/**
 * Entitlement を「まだあること」を条件にして書く。
 *
 * 条件 attribute_exists(id)（その項目がもうあること）を、いつも付けます。
 *   - Webhook が「退会の印がない」と確かめた直後に、退会の処理が Entitlement を消すことがあります。
 *     DynamoDB の Update は「項目がなければ作る」ので、条件なしで書くと、消したはずの Entitlement を
 *     作り直してしまいます。
 *   - 正しい申し込みでは、Entitlement は必ず先にあります。支払いフォームを作る createCheckoutSession が、
 *     フォームより先に Entitlement を作って Customer を保存する（ensureCustomer）からです。
 *     索引（GSI）は書き込みから少し遅れて反映されるので、索引では見つからないこともありますが、
 *     項目そのものはあるので、この条件は通ります。
 * 条件に合わなければエラーを投げて 500 を返します。Stripe が送り直したときには、
 * Customer に退会の印が付いているので、ownerOfCustomer の判定で見送られます。
 *
 * @param sub 利用者の sub（＝ Entitlement の id）
 * @param fields 書く項目
 * @throws Entitlement がないとき（分かりやすい文言のエラーにして投げる）
 */
async function updateExistingEntitlement(sub: string, fields: Record<string, string | boolean | null>): Promise<void> {
  try {
    await updateEntitlement(sub, fields, { expression: "attribute_exists(#id)", names: { "#id": "id" } });
  } catch (e) {
    // ConditionalCheckFailedException ＝ 条件に合わなかった（ここでは「Entitlement がない」）
    if ((e as { name?: string }).name !== "ConditionalCheckFailedException") throw e;
    throw new Error(`利用者 ${sub} の Entitlement がないため、月額プランを書きませんでした（退会の処理と行き違った可能性があります）`);
  }
}

/**
 * 月額プラン：その人のサブスクリプションを Stripe から取り直して、Entitlement に書く。
 * 通知の中身は使わないので、通知の順番が入れ替わっても、最後には Stripe の今の状態になります。
 * 退会した人の Customer なら、権利は書かずに、残っている subscription の解約だけを行います。
 */
async function syncSubscription(customerId: string): Promise<void> {
  const owner = await ownerOfCustomer(customerId);
  if (owner.kind === "deleted") return cancelLeftoverSubscriptions(customerId);
  // status: "all" ＝ 解約済みのものも含めて、すべて取る（反映するものは pickSubscription で選ぶ）
  const subs = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  const fields = subscriptionFields(pickSubscription(subs.data));
  await updateExistingEntitlement(owner.sub, { ...fields, stripeCustomerId: customerId });
  console.log(`月額プランを反映しました（状態：${fields.subscriptionStatus ?? "なし"}）`);
}

/**
 * 3か月パック：Checkout Session を Stripe から取り直して支払い済みかを確かめ、期限を延ばす。
 * 二重延長を防ぐ DB の処理は _lib/pass-extension.ts にあります（04-billing.md 4-2-1）。
 */
async function extendPass(customerId: string, sessionId: string, paidAt: Date): Promise<void> {
  const owner = await ownerOfCustomer(customerId);
  if (owner.kind === "deleted") {
    /*
      退会した人なら、期限を延ばさない（Entitlement を作り直さないため。理由は ownerOfCustomer を参照）。
      ただし、お金は受け取っている可能性があるので、開発者が気づいて返金を判断できるように console.error で知らせます。
      返金そのものは自動ではしません（開発者が Stripe のダッシュボードで判断する）。
      ログには Customer と Checkout Session の ID だけを出します（個人の情報は出さない）。
      パックの延長が退会と行き違って 500 になった通知（_lib/pass-extension.ts）も、送り直されたときにここに来ます。
    */
    console.error(
      `退会した人の Customer（${customerId}）に、3か月パックの支払いの通知が届きました（Checkout Session ${sessionId}）。` +
        "権利は付けていません。返金が必要かを確認してください",
    );
    return;
  }
  // 通知の中身ではなく、Stripe から取り直した Checkout Session で確かめる
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  const result = await extendPassOnce({ sub: owner.sub, customerId, session, paidAt });
  switch (result.kind) {
    case "extended":
      console.log(`3か月パックの期限を延ばしました（${result.before ?? "なし"} → ${result.after}）`);
      break;
    case "already-processed":
      console.log("この支払いは処理済みです（同じ通知が重なって届いた）");
      break;
    case "not-extended":
      console.log(`パックを延ばしませんでした：${result.reason}`);
      break;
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
        await extendPass(action.customerId, action.sessionId, action.paidAt);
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
