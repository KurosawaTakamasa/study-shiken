/*
  ================================================================
  基本情報：SNS シェア用の結果カードを作る・読む（M12。Cloudflare 移行の CF-4）
  ================================================================
  今の Lambda createShareCard（apps/fe/amplify/functions/create-share-card/handler.ts）を、D1 に書き直したものです。
  カードを読む操作 getShareCard は、新しく足しました。今はシェアのページ（apps/fe/src/lib/share-cards.ts）が
  AppSync の ShareCard.get をゲストの権限で直接呼んでいますが、Cloudflare では画面が表を直接読めないので、
  同じことをする操作を API に置きます。

  操作：
    POST /v1/createShareCard  … カードを作る（上書きする）。ゲストも呼べる
        本文：{ attemptId }（ログインした人。本人の受験だけ）か { token }（ゲスト。採点のときに受け取ったトークン）の、どちらか1つ
        結果：{ shareId, card } … カードの ID（/share/<ID> の URL に使う）と、カードの中身
    POST /v1/getShareCard     … カードを1件読む。だれでも呼べる
        本文：{ id }（カードの ID）
        結果：{ mode, score, correctCount, total, streak, daysToExam }。ない・期限を過ぎた・形の違う ID なら null

  ■ カードの数値は、画面から受け取らない（docs/spec/02-data-model.md 2-4）
    画面から届いた「点数」をそのまま使うと、開発者ツールで書き換えた偽のカードを作れてしまいます。そこで、
      ログインした人 … D1 に保存された受験の記録（Attempt）から取る。本人の受験だけ
      ゲスト        … 採点した操作（submitGuestAttempt）が秘密の鍵で署名したトークンの中身から取る。
                      署名が合わない（書き換えられた）・1時間を過ぎたトークンは断る（lib/share-token.ts）
    連続学習日数と受験日までの日数は、ログインした人だけ、サーバーの記録（UserStats・UserSettings）から入れます。
    ゲストにはサーバーの記録がないので、入れません。

  ■ 同じ結果は同じカード（2026-11-23 開発者の決定）
    カードの ID を、受験ID（ゲストはトークンの署名）と秘密の鍵から決めます（lib/share-token.ts）。
    何回シェアしても、同じ ID の行を上書きするだけなので（INSERT … ON CONFLICT DO UPDATE）、カードが増え続けません。
    そのため、仕様のはじめの案だった「1人1時間10件まで」の回数の制限は置いていません。
    上書きのたびに、連続学習日数・受験日までの日数は、その時点の値になります。

  ■ カードは90日で消える
    ttl（この時刻を過ぎたら消す時刻。UNIX 時間の秒。TTL＝Time To Live）を、作った（上書きした）時から90日後にします。
    DynamoDB は ttl を過ぎた行を自動で消してくれましたが、D1 にはそのしくみがないので、
    定期実行（CF-7）がまとめて消します。消されるまでの間も見えないように、getShareCard は ttl を過ぎた行を「ない」として扱います。

  ■ セキュリティ
    - カードはだれでも見られる公開のページになるので、userId・名前・メールアドレスは表に入れず、結果にも返しません。
    - 受験ID でカードを作れるのは、ログインした本人だけです。だれの受験かは、ログインの印（userIdOf）からだけ決めます。
      他人の受験ID を渡されたときは、「ない」ときと同じ答え（404）にします（「他人のものです」と答えると、
      その ID の受験があることが分かってしまうため）。
    - カードの一覧を返す操作はありません。ID（推測できない22文字）を知っている人だけがカードを開けます。
*/

import { Hono } from "hono";

import { jstDate } from "../../../fe/shared/date";
import { examCountdown } from "../../../fe/shared/my-stats";
import { isShareId, parseShareCard, SHARE_CARD_TTL_DAYS, type ShareCardContent } from "../../../fe/shared/share-card";
import { displayStreak } from "../../../fe/shared/streak";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { ApiError } from "../lib/errors";
import { readBody } from "../lib/request";
import { shareIdForAttempt, shareIdForToken, shareSecret, verifyShareToken } from "../lib/share-token";
import { readStreak } from "../lib/streak";

export const feShareRoutes = new Hono<AppEnv>();

/** 画面に出すエラーの文（今の Lambda と同じ文言） */
const MESSAGE = {
  both: "受験ID かトークンの、どちらか1つを指定してください",
  notFound: "受験の記録が見つかりません",
  expired: "シェアできる時間（採点から1時間）を過ぎました。もう一度解くと、シェアできます。",
  invalid: "シェアの情報が正しくありません。もう一度解くと、シェアできます。",
};

/** 1日の秒数（ttl の計算に使う） */
const DAY_SEC = 24 * 60 * 60;

/** Attempt から読む項目 */
type AttemptRow = {
  mode: string | null;
  correctCount: number;
  total: number;
  score: number | null;
};

/**
 * 本人の受験の記録を読む。見つからないときと、他人の受験のときは、どちらも null。
 * SQL の条件に「userId = 本人」を入れておくので、他人の行は最初から読まれません
 * （今の Lambda は、読んでから userId を比べていた。D1 では条件に入れるほうが、比べ忘れが起きない）。
 *
 * @param db D1 のデータベース
 * @param attemptId 受験ID（画面から届いた値。? で渡すので、SQL に混ぜられるおそれはない）
 * @param userId 呼んだ人の ID（ログインの印から取り出したもの）
 */
async function getOwnAttempt(db: D1Database, attemptId: string, userId: string): Promise<AttemptRow | null> {
  return db
    .prepare("SELECT mode, correctCount, total, score FROM Attempt WHERE id = ? AND userId = ?")
    .bind(attemptId, userId)
    .first<AttemptRow>();
}

/**
 * 本人の受験日（UserSettings の examDate）を読む。設定していなければ null。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 */
async function readExamDate(db: D1Database, userId: string): Promise<string | null> {
  const row = await db
    .prepare("SELECT examDate FROM UserSettings WHERE id = ?")
    .bind(userId)
    .first<{ examDate: string | null }>();
  return row?.examDate ?? null;
}

/**
 * ログインした人の受験から、カードの中身を作る。
 *
 * @param db D1 のデータベース
 * @param attemptId 受験ID
 * @param userId 本人の ID
 * @param now 今の時刻
 * @returns カードの中身
 * @throws ApiError(404) 受験がない・他人の受験
 */
async function cardFromAttempt(
  db: D1Database,
  attemptId: string,
  userId: string,
  now: Date,
): Promise<ShareCardContent> {
  const attempt = await getOwnAttempt(db, attemptId, userId);
  if (!attempt || (attempt.mode !== "mock" && attempt.mode !== "practice")) {
    throw new ApiError(404, MESSAGE.notFound);
  }

  // 連続学習日数と受験日は、どちらも「おまけ」なので並べて読む（Promise.all ＝ 両方の完了を待つ）
  const [streakState, examDate] = await Promise.all([readStreak(db, userId), readExamDate(db, userId)]);
  // 途切れていれば 0 になる（shared/streak.ts）。カードに「連続0日」と出しても意味がないので、0 は入れない
  const streak = displayStreak(streakState, jstDate(now)).current;
  const countdown = examCountdown(examDate, now);

  return {
    mode: attempt.mode,
    score: attempt.score ?? null,
    correctCount: attempt.correctCount,
    total: attempt.total,
    streak: streak > 0 ? streak : null,
    daysToExam: countdown.kind === "days" ? countdown.days : null,
  };
}

/**
 * カードを作る。
 *   1. 受験ID かトークンの、どちらか1つだけが届いたかを確かめる
 *   2. 受験ID なら本人の受験から、トークンなら署名と期限を確かめた中身から、カードの数値を決める
 *   3. カードの ID の行を作る（同じ ID があれば上書き）
 */
feShareRoutes.post("/createShareCard", async (c) => {
  const body = await readBody(c);
  const { attemptId, token } = body;
  const hasAttempt = typeof attemptId === "string" && attemptId.length > 0;
  const hasToken = typeof token === "string" && token.length > 0;
  // 両方・どちらもない、はどちらも入力の誤り
  if (hasAttempt === hasToken) throw new ApiError(400, MESSAGE.both);

  const secret = shareSecret(c.env);
  const now = new Date();
  let shareId: string;
  let card: ShareCardContent;

  if (hasAttempt) {
    // 受験ID で作れるのは、ログインした本人だけ（ゲストなら userIdOf が 401 で断る）
    const userId = userIdOf(c);
    card = await cardFromAttempt(c.env.DB, attemptId as string, userId, now);
    shareId = shareIdForAttempt(attemptId as string, secret);
  } else {
    // トークンはだれでも書き換えられる値として扱い、署名と期限をここで確かめる
    const verified = verifyShareToken(token as string, secret, now);
    if (!verified.ok) throw new ApiError(400, verified.reason === "expired" ? MESSAGE.expired : MESSAGE.invalid);
    const { mode, score, correctCount, total } = verified.payload;
    card = { mode, score, correctCount, total, streak: null, daysToExam: null };
    shareId = shareIdForToken(verified.signature, secret);
  }

  /*
    3. 行を作る。同じ ID の行がもうあれば、中身・ttl・updatedAt を書き換える
       （INSERT … ON CONFLICT(id) DO UPDATE ＝「作る、ただし同じ id がもうあれば書き換える」。
        excluded.〜 は「いま足そうとした行の値」のこと）。createdAt は最初に作ったときのまま残す。
       userId は入れない（カードは公開されるため。表にもその列がない）。
  */
  const ttl = Math.floor(now.getTime() / 1000) + SHARE_CARD_TTL_DAYS * DAY_SEC;
  const at = nowIso(now);
  await c.env.DB.prepare(
    `INSERT INTO ShareCard (id, mode, score, correctCount, total, streak, daysToExam, ttl, createdAt, updatedAt)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
     ON CONFLICT (id) DO UPDATE SET
       mode         = excluded.mode,
       score        = excluded.score,
       correctCount = excluded.correctCount,
       total        = excluded.total,
       streak       = excluded.streak,
       daysToExam   = excluded.daysToExam,
       ttl          = excluded.ttl,
       updatedAt    = excluded.updatedAt`,
  )
    .bind(shareId, card.mode, card.score, card.correctCount, card.total, card.streak, card.daysToExam, ttl, at)
    .run();

  return c.json({ shareId, card });
});

/**
 * カードを1件読む（シェアのページと、その画像が使う。ログインは要らない）。
 *   - 形の違う ID は、DB に問い合わせる前に null を返す（むだな問い合わせを減らすため。今の画面と同じ）
 *   - ttl を過ぎた行は、定期実行で消される前でも「ない」として null を返す
 *   - 表示に使う項目だけを読み、parseShareCard で形を確かめて返す（壊れた値で画面が落ちないように）
 *
 * 「ない」を 404 ではなく 200 の null で返すのは、今の ShareCard.get と同じ形にして、画面の書き換えを小さくするためです。
 */
feShareRoutes.post("/getShareCard", async (c) => {
  const { id } = await readBody(c);
  if (typeof id !== "string" || !isShareId(id)) return c.json(null);
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await c.env.DB.prepare(
    `SELECT mode, score, correctCount, total, streak, daysToExam FROM ShareCard
     WHERE id = ? AND (ttl IS NULL OR ttl > ?)`,
  )
    .bind(id, nowSec)
    .first();
  return c.json(row ? parseShareCard(row) : null);
});
