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

  ■ 夜 21:00 の枠（ほかの試験。2026-12-06 の S-2。docs/spec/18-sns-multi-exam.md）
    snsEveningPost が、曜日で決まった試験（月 支援士・火 CLF・水 AWS AI・木 SAA・金 AIB・土 G検定・日 Python 実践試験。
    packages/cert-core/src/sns.ts の SNS_EXAM_BY_WEEKDAY）の予定（apps/<試験>/content/sns/queue.json）から、
    今日の分を探して投稿します。流れ（runDailyPost）・2回投稿しないための記録・X の部品は、朝の枠と同じものを使います。
    - 投稿の記録の ID は「x#<問題の ID>」です。配信の問題の ID は試験の名前から始まる（sc-sns-0001・clf-sns-0001 など。
      基本情報は sns-0001）ので、試験をまたいで重なることはありません（2回投稿しないための記録がぶつからない）。
    - 画像は、その試験のサイト（SC_ORIGIN など）の /q/<問題の ID>/x-image から取ってきます。
    - 昼 12:00 の枠（水曜の DVA）も、同じ snsEveningPost に slot: "noon" を渡して動かします。違うのは、時刻と曜日の割りふりだけです。
    - 予定がない日は、開発者にメールを送りません（朝の枠とは違う）。理由は noticeForEvening の説明。
*/

import queueJson from "../../../fe/content/sns/queue.json";
import { SITE_NAME } from "../../../fe/shared/brand";
import { jstDate } from "../../../fe/shared/date";
import { runDailyPost, snsQueueSchema, type DailyPostDeps, type DailyPostResult, type SnsQueueItem } from "../../../fe/shared/sns";
import { snsStatusOf } from "../../../fe/shared/sns-bodies";
import { isSnsQuestionId, parseSnsQueue, SNS_EXAM_LABELS, snsExamOn, type SnsExamId, type SnsSlot } from "@study-shiken/cert-core/sns";

import aibBodies from "../../../aib/content/sns/bodies.generated.json";
import aibQueue from "../../../aib/content/sns/queue.json";
import aifBodies from "../../../aif/content/sns/bodies.generated.json";
import aifQueue from "../../../aif/content/sns/queue.json";
import clfBodies from "../../../clf/content/sns/bodies.generated.json";
import clfQueue from "../../../clf/content/sns/queue.json";
import dvaBodies from "../../../dva/content/sns/bodies.generated.json";
import dvaQueue from "../../../dva/content/sns/queue.json";
import gkBodies from "../../../gk/content/sns/bodies.generated.json";
import gkQueue from "../../../gk/content/sns/queue.json";
import pyjBodies from "../../../pyj/content/sns/bodies.generated.json";
import pyjQueue from "../../../pyj/content/sns/queue.json";
import saaBodies from "../../../saa/content/sns/bodies.generated.json";
import saaQueue from "../../../saa/content/sns/queue.json";
import scBodies from "../../../sc/content/sns/bodies.generated.json";
import scQueue from "../../../sc/content/sns/queue.json";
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
 * 投稿の流れ（runDailyPost）に渡す部品のうち、朝の枠と夜の枠で同じもの（DB の記録・画像の取得・X の API）をそろえる。
 *
 * @param env Worker の env
 * @param deps メール・X・画像の部品（テストでは偽物）
 * @param origin 画像を取ってくるサイトの URL の頭
 * @returns runDailyPost の claim・release・markPosted・fetchImage・x
 */
function postParts(env: Bindings, deps: SnsPostDeps, origin: string): Pick<DailyPostDeps, "claim" | "release" | "markPosted" | "fetchImage" | "x"> {
  const db = env.DB;
  const x =
    deps.x ??
    createXClient({
      apiKey: requireSecret(env, "X_API_KEY"),
      apiSecret: requireSecret(env, "X_API_SECRET"),
      accessToken: requireSecret(env, "X_ACCESS_TOKEN"),
      accessTokenSecret: requireSecret(env, "X_ACCESS_TOKEN_SECRET"),
    });
  return {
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
  };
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

  try {
    // 取り込んだ queue.json を、決まった形かどうか確かめてから使う
    const queue = snsQueueSchema.parse(queueJson);
    const result = await runDailyPost({ today, queue, origin, statusOf: snsStatusOf, ...postParts(env, deps, origin) });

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

// ---------------------------------------------------------------
// 夜 21:00・昼 12:00 の枠（ほかの試験。S-2。昼の枠は 2026-12-27 に追加）
// ---------------------------------------------------------------

/** 試験ごとの配信の予定（queue.json）。ビルドのときに取り込む（Workers にはディスクがないため。朝の枠と同じ） */
const EVENING_QUEUES: Record<SnsExamId, unknown> = { sc: scQueue, clf: clfQueue, aif: aifQueue, saa: saaQueue, aib: aibQueue, gk: gkQueue, pyj: pyjQueue, dva: dvaQueue };

/**
 * 試験ごとの、配信の問題の本文（packages/cert-core/scripts/build-sns.ts が作る bodies.generated.json）。
 * ここで使うのは問題の状態（status）だけです。正解・解説のファイル（keys.generated.json）は、この Worker には取り込みません。
 */
const EVENING_BODIES: Record<SnsExamId, readonly { id: string; status: string }[]> = {
  sc: scBodies,
  clf: clfBodies,
  aif: aifBodies,
  saa: saaBodies,
  aib: aibBodies,
  gk: gkBodies,
  pyj: pyjBodies,
  dva: dvaBodies,
};

/**
 * 試験ごとの、答えのページのサイトの URL の頭（画像を取ってくる所と、投稿に付けるリンク）。
 *
 * @param env Worker の env（cloudflare.config.ts の SC_ORIGIN など）
 * @param exam 試験の ID
 */
function eveningOrigin(env: Bindings, exam: SnsExamId): string {
  const origins: Record<SnsExamId, string> = {
    sc: env.SC_ORIGIN,
    clf: env.CLF_ORIGIN,
    aif: env.AIF_ORIGIN,
    saa: env.SAA_ORIGIN,
    aib: env.AIB_ORIGIN,
    gk: env.GK_ORIGIN,
    pyj: env.PYJ_ORIGIN,
    dva: env.DVA_ORIGIN,
  };
  return origins[exam];
}

/**
 * 問題の状態を返す（予定の問題が「確認済み」かを、投稿の前に確かめるため）。
 * 配信の問題の ID の形でないもの（練習・模擬試験の問題）は、状態が分からないもの（undefined）として扱い、投稿しません。
 *
 * @param exam 試験の ID
 * @param id 問題の ID
 */
function eveningStatusOf(exam: SnsExamId, id: string): string | undefined {
  if (!isSnsQuestionId(exam, id)) return undefined;
  return EVENING_BODIES[exam].find((b) => b.id === id)?.status;
}

/** 枠の名前（ログと、開発者へのメールに出す） */
const SLOT_LABELS: Record<SnsSlot, string> = { evening: "夜", noon: "昼" };

/** 枠の指定（slot。省略は夜）と、手で動かすときの指定（テスト用に、予定と問題の状態を差しかえられる） */
export type SnsEveningOptions = SnsPostOptions & {
  slot?: SnsSlot;
  queue?: SnsQueueItem[];
  statusOf?: (questionId: string) => string | undefined;
};

/**
 * 夜の枠の結果。
 *   no-slot  … その枠では投稿しない曜日（昼の枠の、水曜でない日）
 *   disabled … この環境では自動で投稿しない
 *   それ以外 … 朝の枠と同じ結果に、試験の ID を付けたもの
 */
export type EveningPostResult = { outcome: "no-slot" } | { outcome: "disabled" } | (DailyPostResult & { exam: SnsExamId });

/**
 * 夜の枠で、投稿しなかったときの開発者への知らせの文。
 *
 * ■ 予定がない日（no-item）は知らせない
 *   5つの試験の予定は、問題の確認と開発者の承認（計画書の S-3）が済むまで空です。朝の枠と同じく「予定がない」と
 *   メールを送ると、それまで平日は毎晩メールが届き、本当に見てほしい知らせ（失敗など）が埋もれてしまいます。
 *   予定を入れ忘れても、困るのは「その夜に投稿されない」ことだけ（2回投稿のような迷惑はない）なので、ログに残すだけにします。
 *   一方、予定はあるのに承認されていない・問題が確認済みでない、は開発者が手を動かせば直るので、朝の枠と同じく知らせます。
 *
 * @param result 投稿の流れの結果
 * @param exam 試験の ID
 * @param today 今日の日付
 * @param slotLabel 枠の名前（夜・昼）
 */
function noticeForEvening(result: DailyPostResult, exam: SnsExamId, today: string, slotLabel: string): { subject: string; body: string } | null {
  const name = SNS_EXAM_LABELS[exam];
  const queuePath = `apps/${exam}/content/sns/queue.json`;
  switch (result.outcome) {
    case "not-approved":
      return {
        subject: `X の${slotLabel}の1問（${name}）：${today} の予定が承認されていません`,
        body: `${today} の予定（${result.questionId}）は approved が false のため、投稿しませんでした。\n${queuePath} を確かめて、approved を true にしてから push してください。`,
      };
    case "not-reviewed":
      return {
        subject: `X の${slotLabel}の1問（${name}）：${result.questionId} が確認済みではありません`,
        body: `${today} の予定（${result.questionId}）は、問題の status が reviewed ではないため、投稿しませんでした。\n問題を確かめて reviewed にし、npm run sns:build -w @study-shiken/cert-core で生成ファイルを作り直してから push してください。`,
      };
    default:
      return null;
  }
}

/**
 * 夜 21:00（options.slot が "noon" なら昼 12:00）の1問を投稿する（その枠・その日の曜日の試験）。
 *
 * @param env Worker の env
 * @param deps メール・X・画像の部品
 * @param options 手で動かすときの指定（now・force・origin と、テスト用の queue・statusOf）
 * @returns 投稿の結果
 * @throws X の API などが失敗したとき（開発者に知らせてから投げる）
 */
export async function snsEveningPost(env: Bindings, deps: SnsPostDeps, options: SnsEveningOptions = {}): Promise<EveningPostResult> {
  const now = options.now ?? new Date();
  const today = jstDate(now);
  const slot = options.slot ?? "evening";
  const slotLabel = SLOT_LABELS[slot];
  const exam = snsExamOn(slot, today);
  if (!exam) {
    console.log(`${today} は${slotLabel}の枠で投稿しない曜日です（計画書 18 の 3章）`);
    return { outcome: "no-slot" };
  }
  if (env.SNS_POST_ENABLED !== "true" && options.force !== true) {
    console.log("この環境では自動で投稿しません（SNS_POST_ENABLED が true のときだけ。cloudflare.config.ts の説明）");
    return { outcome: "disabled" };
  }
  const origin = options.origin ?? eveningOrigin(env, exam);

  try {
    // 取り込んだ queue.json を、決まった形（その試験の配信の問題の ID だけ）かどうか確かめてから使う
    const queue = options.queue ?? parseSnsQueue(EVENING_QUEUES[exam], exam);
    const statusOf = options.statusOf ?? ((id: string) => eveningStatusOf(exam, id));
    const result = await runDailyPost({
      today,
      queue,
      origin,
      // runDailyPost は基本情報の状態の型で受け取るが、比べるのは reviewed・published かどうかだけ（isPostableStatus）
      statusOf: statusOf as DailyPostDeps["statusOf"],
      ...postParts(env, deps, origin),
    });

    console.log(`${slotLabel}の枠（${exam}）の結果：${JSON.stringify(result)}`);
    const notice = noticeForEvening(result, exam, today, slotLabel);
    if (notice) await notifyAdmin(env, deps.mailer, notice.subject, notice.body);
    return { ...result, exam };
  } catch (e) {
    const message = (e as Error).message;
    console.error(`${slotLabel}の枠（${exam}）の投稿に失敗しました：${message}`);
    await notifyAdmin(
      env,
      deps.mailer,
      `X の${slotLabel}の1問（${SNS_EXAM_LABELS[exam]}）：${today} の投稿に失敗しました`,
      `${today} の${slotLabel}の枠（${exam}）の投稿に失敗しました。\n\n理由：${message}\n\n次のこの試験の曜日に、次の予定を投稿します（この日の分は、手で動かさない限り投稿されません）。`,
    );
    throw e;
  }
}
