/*
  ================================================================
  Lambda snsDailyPost：X に「今日の1問」を自動で投稿する（毎朝 7:30 に自動で動く）
  ================================================================
  docs/spec/05-operations.md 6-5。だれが呼ぶか：EventBridge Scheduler（AWS の「決まった時刻に動かす」しくみ）。
  設定は resource.ts の schedule。

  手順（中身は shared/sns.ts の runDailyPost。ここは、本物の部品をそろえて渡す役）：
    1. 配信の予定（content/sns/queue.json）から、今日の日付のものを探す
    2. 開発者が承認していて（approved: true）、問題が確認済み（reviewed）であることを確かめる
    3. 投稿の記録（SnsPostLog）に「これから投稿する」と書く。もう記録があれば、投稿済みなので終わる
    4. 問題の画像を、アプリの URL（/q/<問題ID>/x-image）から取ってきて、X に送って投稿する
    5. 記録に、X の投稿の ID を書き足す
    投稿できなかった・今日の予定がなかった、というときは、開発者にメールで知らせます。

  ■ 配信の予定と問題は、プログラムの中に取り込んである
    queue.json と問題の本文は、import でこの関数に取り込まれます（デプロイのときの中身で固定される）。
    予定を変えたら、Git に push してデプロイし直すと反映されます。
    開発者が approved: true にしてコミットしたものだけが投稿される、という流れを保つためでもあります。

  ■ 本番（main）だけが、自動で投稿する（SNS_POST_ENABLED）
    この関数は、sandbox・dev・main のどの環境にも作られ、どれも毎朝 7:30 に動きます。
    全部が投稿すると、同じ問題が3回投稿されてしまうので、自動で投稿するのは main だけにしています
    （amplify/backend.ts が、main のときだけ SNS_POST_ENABLED を "true" にする）。
    ほかの環境では、手で動かして { "force": true } を渡したときだけ投稿します（動作の確認用）。

  ■ 手で動かして確かめるとき（AWS の権限がある人だけが呼べる）
    { "now": "2026-11-20T00:00:00Z" }        … 「今」の時刻を指定する（その日の予定を投稿する）
    { "force": true }                        … main 以外の環境でも投稿する
    { "origin": "https://fe.study-shiken.com" } … 画像とリンクに使うサイトを指定する
        （sandbox の既定は手元の http://localhost:3000 で、Lambda からは見えないため、確認のときに指定する）
    注意：force で投稿すると、X の本物のアカウントに本当に投稿されます。確認のあと、X の画面で消してください。

  ■ ログに出さないもの
    X の鍵と署名は、ログにもメールにも出しません（x-client.ts）。メールアドレスも出しません。
*/

import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { DeleteCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import queueJson from "../../../content/sns/queue.json";
import { SITE_NAME } from "../../../shared/brand";
import { jstDate } from "../../../shared/date";
import { runDailyPost, snsQueueSchema, type DailyPostResult, type SnsQueueItem } from "../../../shared/sns";
import { snsStatusOf } from "../../../shared/sns-bodies";
import { ddb, tableName } from "../_lib/db";
import { createXClient, X_IMAGE_MAX_BYTES } from "./x-client";

const ses = new SESv2Client({});

/** 手で動かすときに渡せる値（自動で動くときは、どれも渡されない） */
type ManualEvent = { now?: string; force?: boolean; origin?: string };

/** 環境変数を読む。設定されていなければ、すぐにエラーにする（設定漏れに早く気づくため。値はログに出さない） */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`環境変数 ${name} が設定されていません`);
  return value;
}

/**
 * 問題の画像（PNG）を、アプリの URL から取ってくる。
 *
 * @param origin サイトの URL の頭
 * @param questionId 配信専用の問題の ID
 */
async function fetchQuestionImage(origin: string, questionId: string): Promise<Uint8Array> {
  const url = `${origin}/q/${questionId}/x-image`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`問題の画像を取れませんでした：${response.status} ${url}`);
  // 画像ではないもの（エラーのページなど）を、そのまま X に送らないようにする
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/png")) throw new Error(`問題の画像の種類が PNG ではありません：${type} ${url}`);
  const image = new Uint8Array(await response.arrayBuffer());
  if (image.byteLength === 0 || image.byteLength > X_IMAGE_MAX_BYTES) {
    throw new Error(`問題の画像の大きさが正しくありません：${image.byteLength} バイト`);
  }
  return image;
}

/**
 * 投稿の記録（SnsPostLog）に「これから投稿する」と書く。
 * ConditionExpression: "attribute_not_exists(id)" ＝「同じ id の記録がまだないときだけ書く」という条件です。
 * 「あるかを読む → なければ書く」を2回の操作に分けると、その間に別の実行が割り込めますが、
 * 条件つきの書き込みは1回の操作なので、同時に2つ動いても、書けるのは片方だけです。
 *
 * @returns 書けたら true。もう記録があれば false（＝投稿済み）
 */
async function claimPost(logId: string, item: SnsQueueItem): Promise<boolean> {
  const now = new Date().toISOString();
  try {
    await ddb.send(
      new PutCommand({
        TableName: tableName("TABLE_SNS_POST_LOG"),
        Item: {
          id: logId,
          platform: "x",
          questionId: item.questionId,
          type: "question",
          postedAt: now,
          // createdAt・updatedAt・__typename は、Amplify のモデルの決まった項目（管理画面などで読めるようにそろえる）
          createdAt: now,
          updatedAt: now,
          __typename: "SnsPostLog",
        },
        ConditionExpression: "attribute_not_exists(id)",
      }),
    );
    return true;
  } catch (e) {
    // 条件に合わなかった（＝もう記録がある）ときのエラー。それ以外のエラーは、そのまま上に伝える
    if ((e as { name?: string }).name === "ConditionalCheckFailedException") return false;
    throw e;
  }
}

/** 投稿できなかったときに、記録を消す（次に動かしたとき、やり直せるように） */
async function releasePost(logId: string): Promise<void> {
  await ddb.send(new DeleteCommand({ TableName: tableName("TABLE_SNS_POST_LOG"), Key: { id: logId } }));
}

/** 投稿できたら、記録に X の投稿の ID を書き足す */
async function markPosted(logId: string, postId: string): Promise<void> {
  const now = new Date().toISOString();
  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_SNS_POST_LOG"),
      Key: { id: logId },
      UpdateExpression: "SET postId = :postId, postedAt = :now, updatedAt = :now",
      ExpressionAttributeValues: { ":postId": postId, ":now": now },
    }),
  );
}

/**
 * 開発者にメールで知らせる。送れなくても例外は投げない（知らせに失敗しても、もとの結果を変えないため）。
 *
 * @param subject 件名
 * @param body 本文（鍵や個人情報を入れない）
 */
async function notifyAdmin(subject: string, body: string): Promise<void> {
  const from = process.env.NOTICE_FROM_EMAIL;
  const to = process.env.ADMIN_NOTICE_EMAIL;
  if (!from || !to) {
    console.warn("通知メールの設定がないため、送りませんでした");
    return;
  }
  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: `【${SITE_NAME}】${subject}`, Charset: "UTF-8" },
            Body: { Text: { Data: body, Charset: "UTF-8" } },
          },
        },
      }),
    );
  } catch (e) {
    console.warn(`通知メールを送れませんでした：${(e as Error).message}`);
  }
}

/** 投稿しなかったときの、開発者への知らせの文（投稿できたとき・投稿済みのときは知らせない） */
function noticeFor(result: DailyPostResult, today: string): { subject: string; body: string } | null {
  switch (result.outcome) {
    case "no-item":
      return {
        subject: `X の今日の1問：${today} の予定がありません`,
        body: `${today} の配信の予定（content/sns/queue.json）がないため、投稿しませんでした。\n予定を足して、approved を true にしてから push してください。`,
      };
    case "not-approved":
      return {
        subject: `X の今日の1問：${today} の予定が承認されていません`,
        body: `${today} の予定（${result.questionId}）は approved が false のため、投稿しませんでした。\n内容を確かめて、approved を true にしてから push してください。`,
      };
    case "not-reviewed":
      return {
        subject: `X の今日の1問：${result.questionId} が確認済みではありません`,
        body: `${today} の予定（${result.questionId}）は、問題の status が reviewed ではないため、投稿しませんでした。`,
      };
    default:
      return null;
  }
}

/** Lambda の入口 */
export const handler = async (event: ManualEvent | undefined) => {
  const now = event?.now ? new Date(event.now) : new Date();
  const today = jstDate(now);

  // 本番（main）以外では、手で force を付けて動かしたときだけ投稿する（ファイル先頭の説明）
  if (process.env.SNS_POST_ENABLED !== "true" && event?.force !== true) {
    console.log("この環境では自動で投稿しません（投稿するのは本番だけ。確認するときは force: true を渡す）");
    return { outcome: "disabled" as const };
  }

  // 画像とリンクに使うサイト。先頭の APP_ORIGINS は、本番では独自ドメイン（amplify/backend.ts）
  const origin = event?.origin ?? (process.env.APP_ORIGINS ?? "").split(",")[0];

  try {
    // 取り込んだ queue.json を、決まった形かどうか確かめてから使う
    const queue = snsQueueSchema.parse(queueJson);
    const x = createXClient({
      apiKey: requireEnv("X_API_KEY"),
      apiSecret: requireEnv("X_API_SECRET"),
      accessToken: requireEnv("X_ACCESS_TOKEN"),
      accessTokenSecret: requireEnv("X_ACCESS_TOKEN_SECRET"),
    });

    const result = await runDailyPost({
      today,
      queue,
      origin,
      statusOf: snsStatusOf,
      claim: claimPost,
      release: releasePost,
      markPosted,
      fetchImage: (questionId) => fetchQuestionImage(origin, questionId),
      x,
    });

    console.log(`結果：${JSON.stringify(result)}`);
    const notice = noticeFor(result, today);
    if (notice) await notifyAdmin(notice.subject, notice.body);
    return result;
  } catch (e) {
    // 失敗の理由をログとメールに残してから、エラーのまま終わる（Lambda の画面でも「失敗」と分かるように）
    const message = (e as Error).message;
    console.error(`投稿に失敗しました：${message}`);
    await notifyAdmin(
      `X の今日の1問：${today} の投稿に失敗しました`,
      `${today} の投稿に失敗しました。\n\n理由：${message}\n\n次に動かしたときに、もう一度試します（手で動かすこともできます）。`,
    );
    throw e;
  }
};
