/*
  ================================================================
  X に「今日の1問」を自動で投稿する（毎朝 7:30、日本の時刻。Cloudflare 移行の CF-7）
  ================================================================
  今の Lambda snsDailyPost（apps/fe/amplify/functions/sns-daily-post/handler.ts）を、API の Worker の
  定期実行（Cron Trigger ＝ Cloudflare が決まった時刻に Worker の scheduled を呼ぶしくみ）に移したものです。
  時刻の設定は cloudflare.config.ts の triggers、振り分けは src/scheduled/index.ts にあります。

  手順（中身は apps/fe/shared/sns.ts の runDailyPost。ここは、本物の部品をそろえて渡す役。今の Lambda と同じ）：
    1. 配信の予定（apps/fe/content/sns/queue.json）から、今日の日付のものを探す
    2. 開発者が承認していて（approved: true）、問題が確認済み（reviewed）であることを確かめる
    3. 投稿の記録（SnsPostLog）に「これから投稿する」と書く。もう記録があれば、投稿済みなので終わる
    4. 問題の画像を、基本情報のサイト（FE_ORIGIN の /q/<問題ID>/x-image）から取ってきて、X に送って投稿する
    5. 記録に、X の投稿の ID を書き足す
    投稿できなかった・今日の予定がなかった、というときは、開発者にメールで知らせます。

  ■ 2回投稿しないために（今の Lambda と同じ考え方）
    3 の「これから投稿する」の記録は、INSERT … ON CONFLICT(id) DO NOTHING で書き、足された行の数（meta.changes）で
    「自分が書けたか」を見ます。同時に2つ動いても、書けるのは片方だけです（DynamoDB の条件つき書き込みの置きかえ）。

  ■ 自動で投稿するのは、SNS_POST_ENABLED が "true" のときだけ
    切り替え（CF-10）までは、今の AWS の Lambda が毎朝投稿しています。Cloudflare でも投稿すると、
    同じ問題が2回投稿されてしまうので、cloudflare.config.ts の SNS_POST_ENABLED は、切り替えの日まで "false" にしておきます。

  ■ ログ・メールに出さないもの
    X の鍵と署名（x-client.ts）、メールアドレス。
*/

import queueJson from "../../../fe/content/sns/queue.json";
import { SITE_NAME } from "../../../fe/shared/brand";
import { jstDate } from "../../../fe/shared/date";
import { runDailyPost, snsQueueSchema, type DailyPostDeps, type DailyPostResult, type SnsQueueItem } from "../../../fe/shared/sns";
import { snsStatusOf } from "../../../fe/shared/sns-bodies";
import type { Bindings } from "../env";
import { nowIso } from "../lib/db";
import type { Mailer } from "../lib/mail";
import { createXClient, X_IMAGE_MAX_BYTES } from "../lib/x-client";

/** 投稿に使う部品（テストでは偽物を渡す） */
export type SnsPostDeps = {
  /** メールを送る関数（開発者への知らせ） */
  mailer: Mailer;
  /** X の API。省略なら env の4つの鍵で本物を作る */
  x?: DailyPostDeps["x"];
  /** 画像を取ってくる関数。省略なら fetch */
  fetchImage?: (origin: string, questionId: string) => Promise<Uint8Array>;
};

/** 手で動かすときの指定（テスト・確認用。定期実行では使わない） */
export type SnsPostOptions = { now?: Date; force?: boolean; origin?: string };

/**
 * 問題の画像（PNG）を、基本情報のサイトから取ってくる。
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

/** env の秘密の値を読む。なければすぐにエラーにする（値はログに出さない） */
function requireSecret(env: Bindings, name: "X_API_KEY" | "X_API_SECRET" | "X_ACCESS_TOKEN" | "X_ACCESS_TOKEN_SECRET"): string {
  const value = env[name];
  if (!value) throw new Error(`secret の ${name} が設定されていません`);
  return value;
}

/** 投稿しなかったときの、開発者への知らせの文（投稿できたとき・投稿済みのときは知らせない。今の Lambda と同じ文） */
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

/**
 * 開発者にメールで知らせる。宛先（ADMIN_NOTICE_EMAIL）がなければ送らない。送れなくても例外は投げない。
 */
async function notifyAdmin(env: Bindings, mailer: Mailer, subject: string, body: string): Promise<void> {
  if (!env.ADMIN_NOTICE_EMAIL) {
    console.warn("通知メールの宛先（ADMIN_NOTICE_EMAIL）がないため、送りませんでした");
    return;
  }
  try {
    await mailer({ to: env.ADMIN_NOTICE_EMAIL, subject: `【${SITE_NAME}】${subject}`, text: body });
  } catch (e) {
    console.warn("通知メールを送れませんでした", (e as Error).name);
  }
}

/**
 * 今日の1問を投稿する。
 *
 * @param env Worker の env
 * @param deps メール・X・画像の部品
 * @param options 手で動かすときの指定（now・force・origin）
 * @returns 投稿の結果。自動で投稿しない環境なら { outcome: "disabled" }
 * @throws X の API などが失敗したとき（開発者に知らせてから投げる）
 */
export async function snsDailyPost(
  env: Bindings,
  deps: SnsPostDeps,
  options: SnsPostOptions = {},
): Promise<DailyPostResult | { outcome: "disabled" }> {
  const now = options.now ?? new Date();
  const today = jstDate(now);

  if (env.SNS_POST_ENABLED !== "true" && options.force !== true) {
    console.log("この環境では自動で投稿しません（SNS_POST_ENABLED が true のときだけ。cloudflare.config.ts の説明）");
    return { outcome: "disabled" };
  }
  const origin = options.origin ?? env.FE_ORIGIN;
  const db = env.DB;

  try {
    // 取り込んだ queue.json を、決まった形かどうか確かめてから使う
    const queue = snsQueueSchema.parse(queueJson);
    const x =
      deps.x ??
      createXClient({
        apiKey: requireSecret(env, "X_API_KEY"),
        apiSecret: requireSecret(env, "X_API_SECRET"),
        accessToken: requireSecret(env, "X_ACCESS_TOKEN"),
        accessTokenSecret: requireSecret(env, "X_ACCESS_TOKEN_SECRET"),
      });

    const result = await runDailyPost({
      today,
      queue,
      origin,
      statusOf: snsStatusOf,
      // 「これから投稿する」の記録。もうあれば何もしない（DO NOTHING）ので、足された行が 0 なら投稿済み
      claim: async (logId: string, item: SnsQueueItem) => {
        const at = nowIso();
        const r = await db
          .prepare(
            `INSERT INTO SnsPostLog (id, platform, questionId, type, postedAt, createdAt, updatedAt)
             VALUES (?, 'x', ?, 'question', ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
          )
          .bind(logId, item.questionId, at, at, at)
          .run();
        return r.meta.changes === 1;
      },
      // 投稿できなかったときに記録を消す（次に動かしたとき、やり直せるように）
      release: async (logId: string) => {
        await db.prepare("DELETE FROM SnsPostLog WHERE id = ?").bind(logId).run();
      },
      markPosted: async (logId: string, postId: string) => {
        const at = nowIso();
        await db.prepare("UPDATE SnsPostLog SET postId = ?, postedAt = ?, updatedAt = ? WHERE id = ?").bind(postId, at, at, logId).run();
      },
      fetchImage: (questionId) => (deps.fetchImage ?? fetchQuestionImage)(origin, questionId),
      x,
    });

    console.log(`結果：${JSON.stringify(result)}`);
    const notice = noticeFor(result, today);
    if (notice) await notifyAdmin(env, deps.mailer, notice.subject, notice.body);
    return result;
  } catch (e) {
    // 失敗の理由をログとメールに残してから、エラーのまま終わる（Cloudflare の画面でも「失敗」と分かるように）
    const message = (e as Error).message;
    console.error(`投稿に失敗しました：${message}`);
    await notifyAdmin(
      env,
      deps.mailer,
      `X の今日の1問：${today} の投稿に失敗しました`,
      `${today} の投稿に失敗しました。\n\n理由：${message}\n\n次の朝に、もう一度試します。`,
    );
    throw e;
  }
}
