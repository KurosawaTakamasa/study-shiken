/*
  ================================================================
  定期実行の振り分け（Cloudflare 移行の CF-7）
  ================================================================
  Cloudflare は、cloudflare.config.ts の triggers に書いた時刻（cron の形）になると、Worker の scheduled を呼びます
  （Cron Trigger。今の AWS の EventBridge Scheduler の代わり）。どの時刻で呼ばれたかは controller.cron で分かるので、
  ここで、その時刻の仕事に振り分けます。

  cron の時刻は UTC（協定世界時）で書きます。日本の時刻は UTC の9時間あとです。
    "30 22 * * *" … 毎日 UTC 22:30 ＝ 日本の 7:30。X に「今日の1問」を投稿する（今の Lambda と同じ時刻）
    "0 12 * * *"  … 毎日 UTC 12:00 ＝ 日本の 21:00。X に、ほかの試験の1問を投稿する（夜の枠。2026-12-06 の S-2）。
                    UTC 12:00 と日本の 21:00 は同じ日付なので、曜日もそのまま同じです。どの曜日にどの試験を出すか
                    は、cron の曜日の欄ではなく、プログラムの中（packages/cert-core/src/sns.ts の
                    SNS_EXAM_BY_WEEKDAY）で決めます。割りふりを1か所にまとめ、単体テストで確かめられるようにするためです
    "0 3 * * *"   … 毎日 UTC 3:00 ＝ 日本の 12:00。X に、昼の枠の1問を投稿する（水曜の DVA だけ。2026-12-27 に追加。
                    ほかの曜日は何もしない。曜日を cron に書かない理由は、夜の枠と同じ）
    "0 18 * * *"  … 毎日 UTC 18:00 ＝ 日本の 3:00。期限を過ぎたシェアのカードを消す（使う人の少ない時間）
    "0 19 * * SUN" … 日曜 UTC 19:00 ＝ 日本の月曜 4:00。D1 の中身を R2 に控える（backup.ts）

  ■ シェアのカードを消す理由
    今の DynamoDB では、ttl（この時刻を過ぎたら消してよい）を付けておくと、AWS が自動で消していました。
    D1 にはそのしくみがないので、毎日1回、ttl を過ぎた行を消します。消すまでの間も、getShareCard は期限切れを返しません。
*/

import type { Bindings } from "../env";
import type { Mailer } from "../lib/mail";
import { backupD1 } from "./backup";
import { snsDailyPost, snsEveningPost, type SnsPostDeps } from "./sns-daily-post";

/** X への投稿の時刻（UTC 22:30 ＝ 日本の 7:30） */
export const CRON_SNS_DAILY_POST = "30 22 * * *";
/** X への夜の枠の投稿の時刻（UTC 12:00 ＝ 日本の 21:00。ほかの試験を曜日で順番に。S-2） */
export const CRON_SNS_EVENING_POST = "0 12 * * *";
/** X への昼の枠の投稿の時刻（UTC 3:00 ＝ 日本の 12:00。水曜の DVA だけ） */
export const CRON_SNS_NOON_POST = "0 3 * * *";
/** シェアのカードの片付けの時刻（UTC 18:00 ＝ 日本の 3:00） */
export const CRON_SHARE_CARD_CLEANUP = "0 18 * * *";
/** D1 の控えの時刻（日曜の UTC 19:00 ＝ 日本の月曜 4:00） */
export const CRON_WEEKLY_BACKUP = "0 19 * * SUN";

/**
 * 期限（ttl。1970年からの秒数）を過ぎたシェアのカードを消す。
 *
 * @param db D1 のデータベース
 * @param now 今の時刻
 * @returns 消した行の数
 */
export async function cleanupShareCards(db: D1Database, now: Date = new Date()): Promise<number> {
  const r = await db.prepare("DELETE FROM ShareCard WHERE ttl IS NOT NULL AND ttl < ?").bind(Math.floor(now.getTime() / 1000)).run();
  return r.meta.changes;
}

/**
 * 定期実行の入口（src/index.ts の scheduled から呼ぶ）。
 *
 * @param cron 呼ばれた時刻の cron（controller.cron）
 * @param env Worker の env
 * @param deps メールなどの部品
 */
export async function runScheduled(
  cron: string,
  env: Bindings,
  deps: { mailer: Mailer } & Omit<SnsPostDeps, "mailer">,
): Promise<void> {
  if (cron === CRON_SNS_DAILY_POST) {
    await snsDailyPost(env, deps);
    return;
  }
  if (cron === CRON_SNS_EVENING_POST) {
    await snsEveningPost(env, deps);
    return;
  }
  if (cron === CRON_SNS_NOON_POST) {
    await snsEveningPost(env, deps, { slot: "noon" });
    return;
  }
  if (cron === CRON_SHARE_CARD_CLEANUP) {
    const count = await cleanupShareCards(env.DB);
    console.log(`期限を過ぎたシェアのカードを ${count} 件消しました`);
    return;
  }
  if (cron === CRON_WEEKLY_BACKUP) {
    const r = await backupD1(env.DB, env.BACKUP);
    console.log(`D1 の控えを ${r.key} に書きました（${Object.values(r.counts).reduce((a, b) => a + b, 0)} 行）。古い控えを ${r.deleted.length} 個消しました`);
    return;
  }
  // 設定と食い違っている（時刻を変えたのに、ここを直し忘れた）。気づけるようにエラーにする
  throw new Error(`知らない定期実行の時刻です：${cron}`);
}
