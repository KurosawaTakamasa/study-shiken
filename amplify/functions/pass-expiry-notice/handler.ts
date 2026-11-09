/*
  ================================================================
  Lambda passExpiryNotice：3か月パックの期限のお知らせ（毎日9時に自動で動く）
  ================================================================
  docs/spec/04-billing.md 4-4。だれが呼ぶか：EventBridge Scheduler（AWS の「決まった時刻に動かす」しくみ）。
  設定は resource.ts の schedule（毎日 9:00、Asia/Tokyo）。

  手順：
    1. Entitlement をすべて読む（Scan）。利用者が少ないうちはこれで十分（増えたら passExpiresAt の索引を検討）
    2. 期限が7日後・昨日の人を選ぶ（shared/pass-notice.ts。月額プランが有効な人は除く）
    3. その人のメールアドレスを Cognito から読む（Entitlement にはメールアドレスを持たないため）
    4. Amazon SES（AWS のメール送信サービス）でメールを送る

  ■ 個人情報の扱い
    メールアドレスは、送るときに Cognito から読むだけで、保存もログへの出力もしません。
    ログには件数と sub の先頭だけを残します。

  ■ 手で動かして確かめるとき
    { "now": "2027-01-31T00:00:00Z" } のように、「今」の時刻を渡して動かせます（AWS の権限がある人だけが呼べる）。
    決まった時刻の自動起動では、この値は渡されません。
*/

import { AdminGetUserCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { ScanCommand, type ScanCommandOutput } from "@aws-sdk/lib-dynamodb";

import { noticeMail, pickNoticeTargets, type NoticeEntitlement } from "../../../shared/pass-notice";
import { ddb, tableName } from "../_lib/db";

const cognito = new CognitoIdentityProviderClient({});
const ses = new SESv2Client({});

/** Entitlement をすべて読む（判断に使う項目だけ） */
async function scanEntitlements(): Promise<NoticeEntitlement[]> {
  const items: NoticeEntitlement[] = [];
  let startKey: ScanCommandOutput["LastEvaluatedKey"];
  do {
    const res: ScanCommandOutput = await ddb.send(
      new ScanCommand({
        TableName: tableName("TABLE_ENTITLEMENT"),
        ProjectionExpression: "id, passExpiresAt, subscriptionStatus, currentPeriodEnd",
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) items.push(item as NoticeEntitlement);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

/**
 * Cognito から、その人のメールアドレスを読む。
 * Amplify の Cognito では、ログインの名前（Username）が sub と同じなので、sub で探せます。
 *
 * @returns メールアドレス。退会などで見つからなければ null
 */
async function emailOf(sub: string): Promise<string | null> {
  try {
    const res = await cognito.send(
      new AdminGetUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: sub }),
    );
    return res.UserAttributes?.find((a) => a.Name === "email")?.Value ?? null;
  } catch (e) {
    if ((e as { name?: string }).name === "UserNotFoundException") return null;
    throw e;
  }
}

/** Lambda の入口 */
export const handler = async (event: { now?: string } | undefined) => {
  const now = event?.now ? new Date(event.now) : new Date();
  const from = process.env.NOTICE_FROM_EMAIL;
  if (!from) throw new Error("NOTICE_FROM_EMAIL（送信元のメールアドレス）が設定されていません");
  const origin = (process.env.APP_ORIGINS ?? "").split(",")[0];

  const targets = pickNoticeTargets(await scanEntitlements(), now);
  console.log(`お知らせの対象：${targets.length} 人`);

  let sent = 0;
  for (const t of targets) {
    const to = await emailOf(t.sub);
    if (!to) {
      console.log(`メールアドレスが見つからないので飛ばしました（${t.sub.slice(0, 8)}…）`);
      continue;
    }
    const mail = noticeMail(t.kind, t.passExpiresAt, `${origin}/pricing`);
    try {
      await ses.send(
        new SendEmailCommand({
          FromEmailAddress: from,
          Destination: { ToAddresses: [to] },
          Content: {
            Simple: {
              Subject: { Data: mail.subject, Charset: "UTF-8" },
              Body: { Text: { Data: mail.body, Charset: "UTF-8" } },
            },
          },
        }),
      );
      sent += 1;
    } catch (e) {
      // 1人に送れなくても、ほかの人には送り続ける（SES のサンドボックスでは、未検証のあて先には送れない）
      console.warn(`送れませんでした（${t.sub.slice(0, 8)}…）：${(e as Error).message}`);
    }
  }
  console.log(`送ったメール：${sent} 通`);
  return { targets: targets.length, sent };
};
