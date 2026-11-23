/*
  ================================================================
  Lambda createShareCard：SNS シェア用の結果カードを作る（M12）
  ================================================================
  だれが呼べるか：ログインユーザー（自分の受験ID で）・ゲスト（採点のときに受け取ったトークンで）
  受け取るもの：attemptId（受験ID）か token（署名つきトークン）の、どちらか1つ
  返すもの：{ shareId, card } … カードの ID（/share/<ID> の URL に使う）と、カードの中身

  ■ カードの数値は、画面から受け取らない（docs/spec/02-data-model.md 2-4）
    画面から届いた「点数」をそのまま使うと、開発者ツールで書き換えた偽のカードを作れてしまいます。
      ログインした人 … サーバーに保存された受験の記録（Attempt）から取る。本人の受験だけ
      ゲスト        … 採点した Lambda（submitGuestAttempt）が署名したトークンの中身から取る。
                      署名が合わない（書き換えられた）・1時間を過ぎたトークンは断る
    連続学習日数と受験日までの日数は、ログインした人だけ、サーバーの記録（UserStats・UserSettings）から入れます。
    ゲストにはサーバーの記録がないので、入れません。

  ■ 同じ結果は同じカード（2026-11-23 開発者の決定）
    カードの ID を、受験ID（ゲストはトークンの署名）と秘密の鍵から決めます（_lib/share-token.ts）。
    何回シェアしても、同じカードを上書きするだけなので、カードが増え続けません。
    そのため、仕様のはじめの案だった「1人1時間10件まで」の回数の制限は置いていません。
    上書きのたびに、連続学習日数・受験日までの日数は、その時点の値になります。

  ■ カードは90日で消える
    ttl（この時刻を過ぎたら DynamoDB が自動で消す。TTL＝Time To Live）を、作った（上書きした）時から90日後にします。
*/

import { GetCommand } from "@aws-sdk/lib-dynamodb";

import { jstDate } from "../../../shared/date";
import { examCountdown } from "../../../shared/my-stats";
import { SHARE_CARD_TTL_DAYS, type ShareCardContent } from "../../../shared/share-card";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { ddb, putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { shareIdForAttempt, shareIdForToken, shareSecret, verifyShareToken } from "../_lib/share-token";
import { readStreak } from "../_lib/streak";

/** 画面に出すエラーの文（Lambda で throw したメッセージが、そのまま画面に届く） */
const MESSAGE = {
  both: "受験ID かトークンの、どちらか1つを指定してください",
  notFound: "受験の記録が見つかりません",
  expired: "シェアできる時間（採点から1時間）を過ぎました。もう一度解くと、シェアできます。",
  invalid: "シェアの情報が正しくありません。もう一度解くと、シェアできます。",
};

/** Attempt から読む項目 */
type AttemptItem = {
  userId: string;
  mode?: string | null;
  correctCount: number;
  total: number;
  score?: number | null;
};

/**
 * 本人の受験の記録を読む。見つからないときと、他人の受験のときは、どちらも undefined。
 * （「他人のものです」と区別して答えると、その ID の受験があることが分かってしまうため。getReview と同じ）
 *
 * @param attemptId 受験ID（画面から届いた値）
 * @param sub 呼んだ人の sub
 */
async function getOwnAttempt(attemptId: string, sub: string): Promise<AttemptItem | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_ATTEMPT"), Key: { id: attemptId } }));
  const item = res.Item as AttemptItem | undefined;
  return item && item.userId === sub ? item : undefined;
}

/**
 * 本人の受験日（UserSettings の examDate）を読む。設定していなければ null。
 *
 * @param sub 本人の sub
 */
async function readExamDate(sub: string): Promise<string | null> {
  const res = await ddb.send(
    new GetCommand({
      TableName: tableName("TABLE_USER_SETTINGS"),
      Key: { id: sub },
      ProjectionExpression: "examDate",
    }),
  );
  const examDate = (res.Item as { examDate?: unknown } | undefined)?.examDate;
  return typeof examDate === "string" ? examDate : null;
}

/**
 * ログインした人の受験から、カードの中身を作る。
 *
 * @param attemptId 受験ID
 * @param sub 本人の sub
 * @param now 今の時刻
 */
async function cardFromAttempt(attemptId: string, sub: string, now: Date): Promise<ShareCardContent> {
  const attempt = await getOwnAttempt(attemptId, sub);
  if (!attempt || (attempt.mode !== "mock" && attempt.mode !== "practice")) throw new Error(MESSAGE.notFound);

  // 連続学習日数と受験日は、どちらも「おまけ」なので並べて読む（Promise.all ＝ 両方の完了を待つ）
  const [streakState, examDate] = await Promise.all([readStreak(sub), readExamDate(sub)]);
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

export const handler: Schema["createShareCard"]["functionHandler"] = async (event) => {
  const { attemptId, token } = event.arguments;
  const hasAttempt = typeof attemptId === "string" && attemptId.length > 0;
  const hasToken = typeof token === "string" && token.length > 0;
  if (hasAttempt === hasToken) throw new Error(MESSAGE.both);

  const secret = shareSecret();
  const now = new Date();
  let shareId: string;
  let card: ShareCardContent;

  if (hasAttempt) {
    // 受験ID で作れるのは、ログインした本人だけ（AppSync の認可ではゲストも通すので、ここで確かめる）
    const sub = requireSub(event.identity);
    card = await cardFromAttempt(attemptId, sub, now);
    shareId = shareIdForAttempt(attemptId, secret);
  } else {
    const verified = verifyShareToken(token as string, secret, now);
    if (!verified.ok) throw new Error(verified.reason === "expired" ? MESSAGE.expired : MESSAGE.invalid);
    const { mode, score, correctCount, total } = verified.payload;
    card = { mode, score, correctCount, total, streak: null, daysToExam: null };
    shareId = shareIdForToken(verified.signature, secret);
  }

  // 同じ ID があれば上書き（同じ結果は同じカード）。userId は入れない（カードは公開されるため）
  const ttl = Math.floor(now.getTime() / 1000) + SHARE_CARD_TTL_DAYS * 24 * 60 * 60;
  await putModelItem(tableName("TABLE_SHARE_CARD"), "ShareCard", { id: shareId, ...card, ttl });

  return { shareId, card };
};
