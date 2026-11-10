/*
  ================================================================
  Lambda deleteAccount：退会（本人のアカウントと、本人のデータを消す）── docs/spec/05-operations.md 5章
  ================================================================
  だれが呼べるか：ログインしている人（本人の分だけ）
  受け取るもの：なし
  返すもの：{ deleted: true, stripe, deletedCounts, anonymizedReports }
            （shared/account-deletion.ts の DeleteAccountResult。画面は戻り値を使わない）

  ■ だれのデータを消すか（セキュリティ）
    消す相手は、AppSync が入れる event.identity の sub（ログイン情報）だけで決めます。
    画面から userId を受け取ると、他人の ID を送って、その人のアカウントを消す悪用ができてしまうためです。

  ■ 手順と、その順番の理由
    1. Stripe の Customer に「退会の印」（metadata の kamokub_deleted_at）を付ける
    2. その Customer の、開いている支払いフォーム（Checkout Session）をすべて閉じる
    3. その Customer の、続いている月額プラン（subscription）をすべて即時に解約する（返金・日割りはしない）
    4. DynamoDB の本人のデータを消す（誤り報告 Report だけは消さずに、本人と結びつかないようにする）
    5. もう一度だけ、本人のデータが残っていないか読み直して、残っていれば消す
    6. 最後に Cognito（ログインのしくみ）のユーザーを消す

    - 1 を最初にするのは、解約すると Stripe から Webhook（Stripe が「こんなことが起きた」と
      アプリに知らせてくる通知）が届くからです。印より先に解約すると、印のない状態で通知が届き、
      Webhook が（4 で消すはずの）権利を書き直してしまうおそれがあります。
      Webhook は印を見て「退会した人なので書かない」と判断します（shared/billing.ts の isDeletedCustomer）。
    - 2 を 3 より先にするのは、別のタブに支払いフォームが開いたままだと、解約のあとにそこで支払われて、
      新しい subscription ができてしまう（退会した人から引き落としが始まる）おそれがあるからです。
      先にフォームを閉じて「新しく増える入口」をふさいでから、今ある subscription を全部解約します。
    - 3 で Entitlement に保存した subscription の ID だけに頼らず、Customer の subscription を Stripe から
      一覧で読むのは、次のように Entitlement に載っていない subscription がありうるからです（2026-11-10 開発者の決定）。
        ・支払いの直後で、Webhook がまだ届いていない（Entitlement にまだ書かれていない）
        ・支払いが滞った（past_due）あとに申し込み直して、古い方が解約されずに残っている
    - Stripe の Customer そのものは消しません。売上の記録として Stripe 側に残す必要があるためです。
    - 5 をするのは、DynamoDB の索引（GSI）の読み取りは少し遅れて反映されることがあり（結果整合性）、
      4 で探したときに、書かれた直後の項目が見つからないことがあるからです。
      また、4 の間に別のタブで受験の記録などが書かれることもあります。
    - 6 を最後にするのは、Cognito のユーザーを消すと、もうログインできず、この API を呼び直せなくなるためです。

  ■ 途中で失敗したとき（冪等性）
    冪等（べきとう）＝ 同じ操作を何回くり返しても、1回やったのと同じ結果になる性質。
    どの手順も「もう終わっていたら何もしない（成功として次へ進む）」ように作っているので、
    途中で失敗しても、本人がもう一度「退会する」を押せば、残りの手順だけが進みます。
    失敗したときは、どこまで終わったかを console.error（CloudWatch Logs に残るログ）に書いてから、エラーにします。
    画面には、手順名などの内部の情報を入れない、やさしいメッセージだけを返します。
    秘密情報（Stripe のキーなど）はログに書きません（CLAUDE.md の「絶対に守るルール」3）。
*/

import { AdminDeleteUserCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { DeleteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import {
  DELETE_ACCOUNT_FAILED_MESSAGE,
  DELETED_USER_ID,
  isCheckoutSessionClosed,
  isStripeResourceMissing,
  shouldCancelSubscription,
  toKebabCase,
  type DeleteAccountResult,
  type UserIdIndexModel,
} from "../../../shared/account-deletion";
import { DELETED_CUSTOMER_METADATA_KEY, isDeletedCustomer } from "../../../shared/billing";
import type { Schema } from "../../data/resource";
import { ddb, tableName } from "../_lib/db";
import { readEntitlement } from "../_lib/entitlement-db";
import { requireSub } from "../_lib/identity";
import { stripe } from "../_lib/stripe";
import { deleteAllByUser, listIdsByUser } from "../_lib/user-data-db";

/** Cognito を操作する道具（関数の外で1回だけ作る。_lib/db.ts の ddb と同じ考え方） */
const cognito = new CognitoIdentityProviderClient({});

/**
 * Stripe の Customer に、退会の印（metadata）を付ける。
 * すでに印があれば（前回の途中で失敗して、呼び直したとき）、最初の日時を残すために書き換えません。
 * Customer が見つからない・消されていれば、印を付ける相手がいないので何もしません。
 *
 * @param customerId 本人の Entitlement に保存された Stripe の Customer の ID
 * @param now 退会の処理を始めた日時（ISO 8601 の文字列）。印の値として保存する
 * @returns 印を付けた（または、すでに付いていた）なら true
 */
async function markCustomerDeleted(customerId: string, now: string): Promise<boolean> {
  try {
    const customer = await stripe().customers.retrieve(customerId);
    // Stripe では、消された Customer は { deleted: true } という形で返ってくる（metadata を持たない）
    if ("deleted" in customer && customer.deleted) return false;
    if (isDeletedCustomer(customer.metadata)) return true;
    // metadata は「指定した名前だけ」が書き換わる（ほかの名前の値は残る）
    await stripe().customers.update(customerId, { metadata: { [DELETED_CUSTOMER_METADATA_KEY]: now } });
    return true;
  } catch (e) {
    if (isStripeResourceMissing(e)) return false;
    throw e;
  }
}

/**
 * その Customer の、開いている支払いフォーム（Checkout Session）をすべて閉じる（expire）。
 * 別のタブに開いたままの支払いフォームで、退会のあとに支払われるのを防ぐためです（ファイル先頭の説明）。
 *
 * Stripe の list(...) は、for await で回すと、続きのページを自動で読んでくれます（自動ページ送り）。
 * for await ＝ 「待ってから次の1件をもらう」をくり返す書き方。1ページに入りきらない件数でも取りこぼしません。
 *
 * @param customerId 本人の Stripe の Customer の ID
 * @returns 今回閉じた件数
 */
async function expireOpenCheckoutSessions(customerId: string): Promise<number> {
  let count = 0;
  try {
    for await (const session of stripe().checkout.sessions.list({ customer: customerId, status: "open" })) {
      try {
        await stripe().checkout.sessions.expire(session.id);
        count++;
      } catch (e) {
        /*
          一覧を読んでから閉じるまでの間に、支払いが終わった・期限が切れた、ということがありえます。
          そのときは閉じる命令がエラーになるので、読み直して、もう閉じていれば成功として次へ進みます。
          （支払いが終わっていた場合も、Customer には退会の印が付いているので、Webhook は権利を書きません。
            それが月額プランなら、このあとの解約で一緒に解約されます。）
        */
        const latest = await stripe().checkout.sessions.retrieve(session.id);
        if (!isCheckoutSessionClosed(latest.status)) throw e;
      }
    }
  } catch (e) {
    // Customer が見つからない＝支払いフォームもない。閉じる必要がないので成功として扱う
    if (isStripeResourceMissing(e)) return count;
    throw e;
  }
  return count;
}

/**
 * その Customer の、続いている月額プラン（subscription）をすべて、即時に解約する。
 * status: "all" で、終わったものも含めて全部読み、shouldCancelSubscription で「続いている」ものだけを解約します
 * （何も付けないと、解約済み以外しか返らない決まりですが、状態の判断を1か所〈shared〉にまとめるために all にしています）。
 * subscriptions.cancel は、引数を付けなければ「今すぐ解約・返金なし・日割りの請求なし」です
 * （04-billing.md：3か月パック・月額の残りの期間は返金しない）。
 *
 * @param customerId 本人の Stripe の Customer の ID
 * @returns 今回解約した件数（もう終わっていたものは数えない）
 */
async function cancelAllSubscriptions(customerId: string): Promise<number> {
  let count = 0;
  try {
    for await (const sub of stripe().subscriptions.list({ customer: customerId, status: "all" })) {
      if (!shouldCancelSubscription(sub.status)) continue;
      try {
        await stripe().subscriptions.cancel(sub.id);
        count++;
      } catch (e) {
        // 見つからない＝もうない。退会としては目的を果たしているので成功として次へ進む
        if (!isStripeResourceMissing(e)) throw e;
      }
    }
  } catch (e) {
    // Customer が見つからない＝ subscription もない
    if (isStripeResourceMissing(e)) return count;
    throw e;
  }
  return count;
}

/**
 * 本人の誤り報告（Report）を、本人と結びつかないようにする（消さずに、userId を DELETED_USER_ID にする）。
 * 仕様（05-operations.md 5章）の「Report の内容を問題の修正に使いたい場合は、userId を消して内容だけ残す」に従います。
 * userId は必須の項目なので空にできず、だれの sub とも重ならない "deleted" に置き換えます（shared/account-deletion.ts）。
 * 条件「userId がまだ本人」を付けているのは、検索してから書き換えるまでの間に変わった項目を、誤って書き換えないためです。
 *
 * @param sub 本人の sub
 * @returns 書き換えた件数
 */
async function anonymizeReports(sub: string): Promise<number> {
  const table = tableName("TABLE_REPORT");
  const ids = await listIdsByUser(table, "Report", sub);
  const now = new Date().toISOString();
  let count = 0;
  for (const id of ids) {
    try {
      await ddb.send(
        new UpdateCommand({
          TableName: table,
          Key: { id },
          UpdateExpression: "SET userId = :deleted, updatedAt = :now",
          ConditionExpression: "userId = :sub",
          ExpressionAttributeValues: { ":deleted": DELETED_USER_ID, ":now": now, ":sub": sub },
        }),
      );
      count++;
    } catch (e) {
      // 条件に合わない＝もう本人のものではない。書き換える必要がないので飛ばす
      if ((e as { name?: string }).name === "ConditionalCheckFailedException") continue;
      throw e;
    }
  }
  return count;
}

/**
 * id ＝ sub の「1人1件」の項目を消す（ないときに消してもエラーにならない）
 *
 * @param envName テーブル名の入った環境変数の名前（例："TABLE_USER_SETTINGS"）
 * @param sub 本人の sub
 * @returns 消したなら 1、もともとなかったなら 0
 */
async function deleteOwnSingleton(envName: string, sub: string): Promise<number> {
  const res = await ddb.send(
    new DeleteCommand({ TableName: tableName(envName), Key: { id: sub }, ReturnValues: "ALL_OLD" }),
  );
  // ReturnValues: "ALL_OLD" ＝ 消す前の項目を返してもらう指定。返ってきたら「あったものを消した」
  return res.Attributes ? 1 : 0;
}

/** 何件もありうるもの：userId の索引で探して消す（モデルの名前と、テーブル名の環境変数の名前） */
const BY_INDEX: [model: UserIdIndexModel, env: string][] = [
  ["ExamSession", "TABLE_EXAM_SESSION"],
  ["Attempt", "TABLE_ATTEMPT"],
  ["AnswerHistory", "TABLE_ANSWER_HISTORY"],
  ["Rating", "TABLE_RATING"],
  ["PassPurchase", "TABLE_PASS_PURCHASE"],
];

/**
 * 1人1件のもの（id ＝ sub）。Entitlement を最後にするのは、ここより前で失敗して呼び直したときに、
 * Stripe の Customer の ID をもう一度読めるようにするためです。
 */
const SINGLETONS: [model: string, env: string][] = [
  ["UserSettings", "TABLE_USER_SETTINGS"],
  ["UserStats", "TABLE_USER_STATS"],
  ["Entitlement", "TABLE_ENTITLEMENT"],
];

/**
 * 退会の入口。手順はファイル先頭の説明のとおり。
 *
 * @param event AppSync から届く情報。event.identity に「呼んだ人」が入っている（引数はない）
 * @returns DeleteAccountResult（削除した件数などの集計）
 * @throws どこかの手順で失敗したとき（ログに進み具合を残す。もう一度呼べば残りが進む）
 */
export const handler: Schema["deleteAccount"]["functionHandler"] = async (event) => {
  // 消す相手は、ログイン情報（sub）だけで決める（画面から届いた値は使わない）
  const sub = requireSub(event.identity);
  /*
    Cognito の AdminDeleteUser には、ユーザー名（username）を渡します。
    AppSync の event.identity.username に入っているので、それを使い、なければ sub を使います
    （このアプリのユーザープールでは、ユーザー名は sub と同じ値です。pass-expiry-notice も sub で AdminGetUser を呼んでいます）。
  */
  const identity = event.identity as { username?: unknown } | null | undefined;
  const username = typeof identity?.username === "string" && identity.username ? identity.username : sub;
  const now = new Date().toISOString();

  // 進み具合（失敗したときのログに使う）。手順名は小文字のケバブケース（例：delete-exam-session）にそろえる
  const done: string[] = [];
  let step = "start";
  const result: DeleteAccountResult = {
    deleted: true,
    stripe: { customerMarked: false, checkoutSessionsExpired: 0, subscriptionsCanceled: 0 },
    deletedCounts: {},
    anonymizedReports: 0,
  };

  /**
   * DynamoDB の本人のデータを消す（手順 4。手順 5 の読み直しでも、同じものをもう一度呼ぶ）。
   * 2回目は、1回目で消し残ったもの・その間に書かれたものだけが見つかって消えます（冪等なので、くり返しても害はない）。
   * 件数は、1回目と2回目の合計にします。
   *
   * @param prefix 手順名の前に付ける言葉（2回目は "sweep-" にして、ログでどちらの回か分かるようにする）
   */
  async function deleteUserData(prefix: string): Promise<void> {
    const add = (model: string, n: number) => {
      result.deletedCounts[model] = (result.deletedCounts[model] ?? 0) + n;
    };
    for (const [model, env] of BY_INDEX) {
      step = `${prefix}delete-${toKebabCase(model)}`;
      add(model, await deleteAllByUser(tableName(env), model, sub));
      done.push(step);
    }

    step = `${prefix}anonymize-report`;
    result.anonymizedReports += await anonymizeReports(sub);
    done.push(step);

    for (const [model, env] of SINGLETONS) {
      step = `${prefix}delete-${toKebabCase(model)}`;
      add(model, await deleteOwnSingleton(env, sub));
      done.push(step);
    }
  }

  try {
    // ---- 1〜3. Stripe（印を付ける → 支払いフォームを閉じる → 解約。この順番は変えない：ファイル先頭の説明） ----
    step = "read-entitlement";
    const ent = await readEntitlement(sub);
    done.push(step);

    const customerId = ent?.stripeCustomerId;
    if (customerId) {
      step = "stripe-mark-customer";
      result.stripe.customerMarked = await markCustomerDeleted(customerId, now);
      done.push(step);

      step = "stripe-expire-checkout-sessions";
      result.stripe.checkoutSessionsExpired = await expireOpenCheckoutSessions(customerId);
      done.push(step);

      step = "stripe-cancel-subscriptions";
      result.stripe.subscriptionsCanceled = await cancelAllSubscriptions(customerId);
      done.push(step);
    }

    // ---- 4. DynamoDB の本人のデータ ----
    await deleteUserData("");

    // ---- 5. もう一度読み直して、残っていたものを消す（索引の読み取りの遅れ・別のタブでの書き込みのため） ----
    await deleteUserData("sweep-");

    // ---- 6. 最後に Cognito のユーザー（これを消すと、もう呼び直せないので必ず最後） ----
    step = "delete-cognito-user";
    try {
      await cognito.send(new AdminDeleteUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username }));
    } catch (e) {
      // もういない＝前回ここまで終わっていた。成功として扱う
      if ((e as { name?: string }).name !== "UserNotFoundException") throw e;
    }
    done.push(step);
  } catch (e) {
    /*
      どこまで終わったかを残す（問い合わせを受けたときに、どこから続ければよいか分かるように）。
      sub は利用者の ID で、秘密の値ではないので、調べるための手がかりとしてログに残します。
      手順名（failedStep）とエラーの中身はログにだけ残し、画面には内部の情報を入れないメッセージだけを返します。
    */
    console.error("deleteAccount failed", {
      sub,
      failedStep: step,
      done,
      deletedCounts: result.deletedCounts,
      anonymizedReports: result.anonymizedReports,
      stripe: result.stripe,
      error: e instanceof Error ? { name: e.name, message: e.message } : String(e),
    });
    throw new Error(DELETE_ACCOUNT_FAILED_MESSAGE);
  }

  console.log("deleteAccount done", { sub, ...result });
  return result;
};
