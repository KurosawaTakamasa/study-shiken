/*
  ================================================================
  連続学習日数（UserStats）を更新する（M11。Lambda から使う）
  ================================================================
  解答を保存した Lambda（submitAttempt・submitSingle）が、最後に recordStudyDay を呼びます。
  計算そのものは shared/streak.ts の nextStreak（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む・DB に書く」だけを受け持ちます。

  ■ 条件つきの書き込み（楽観的ロック）
    「読む → 計算 → 書く」の間に、同じ人の別の提出（2つのタブなど）が先に書くことがあります。
    そのまま書くと、2回分を数えたり、新しい値を古い値で上書きしたりするおそれがあります。
    そこで「読んだときと lastStudyDate が同じなら書く」という条件（ConditionExpression）を付けます。
    条件に合わなかったら（ほかの提出が先に書いた）、読み直してもう一度だけ計算します。
    （create-report/handler.ts の連続投稿の制限と同じやり方です）

  ■ 失敗しても、解答の保存は失敗にしない
    連続日数は「おまけ」の表示で、解答の記録（AnswerHistory）が本体です。
    ここで失敗したからといって「提出できませんでした」と返すと、利用者は解答が消えたと思ってしまいます。
    そこで、呼ぶ側では例外を受け止めてログにだけ残します（recordStudyDaySafely）。
*/

import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { jstDate } from "../../../shared/date";
import { nextStreak, type StreakState } from "../../../shared/streak";
import { ddb, tableName } from "./db";

/**
 * 本人の UserStats から、連続学習日数の値を読む。
 *
 * @param sub 本人の sub（Cognito の利用者ID）
 * @returns 保存されている値。まだ解いたことがなければ null
 */
export async function readStreak(sub: string): Promise<StreakState | null> {
  const res = await ddb.send(
    new GetCommand({
      TableName: tableName("TABLE_USER_STATS"),
      Key: { id: sub },
      // ProjectionExpression ＝ 読む項目を絞る指定。誤り報告の制限の値など、ほかの項目は読まない
      ProjectionExpression: "currentStreak, longestStreak, lastStudyDate",
      // 強い整合性の読み込み：直前に書かれた値を必ず読む（読み直しのときに古い値を読まないように）
      ConsistentRead: true,
    }),
  );
  const item = res.Item as Partial<StreakState> | undefined;
  // UserStats はあっても（誤り報告だけした人など）、まだ解いたことがなければ lastStudyDate がない
  if (!item?.lastStudyDate) return null;
  return {
    currentStreak: item.currentStreak ?? 0,
    longestStreak: item.longestStreak ?? 0,
    lastStudyDate: item.lastStudyDate,
  };
}

/**
 * 連続学習日数の値を書く。読んだときから lastStudyDate が変わっていないときだけ書く。
 * UserStats がまだなければ作る（Amplify が前提にする createdAt・__typename も付ける）。
 *
 * @param sub 本人の sub
 * @param prevDate 読んだときの lastStudyDate（なければ null）
 * @param next 書く値
 * @returns 書けたら true、ほかの提出が先に書いていて書けなかったら false
 */
async function writeStreak(sub: string, prevDate: string | null, next: StreakState): Promise<boolean> {
  const now = new Date().toISOString();
  try {
    await ddb.send(
      new UpdateCommand({
        TableName: tableName("TABLE_USER_STATS"),
        Key: { id: sub },
        UpdateExpression:
          "SET userId = :sub, currentStreak = :cur, longestStreak = :long, lastStudyDate = :day, " +
          "updatedAt = :now, createdAt = if_not_exists(createdAt, :now), #t = :typename",
        // まだ解いたことがなければ「lastStudyDate がない」、あれば「読んだときと同じ」を条件にする
        ConditionExpression: prevDate === null ? "attribute_not_exists(lastStudyDate)" : "lastStudyDate = :prev",
        // __typename は名前の先頭が _ なので、そのまま書けない。#t という別名を付けて書く
        ExpressionAttributeNames: { "#t": "__typename" },
        ExpressionAttributeValues: {
          ":sub": sub,
          ":cur": next.currentStreak,
          ":long": next.longestStreak,
          ":day": next.lastStudyDate,
          ":now": now,
          ":typename": "UserStats",
          ...(prevDate === null ? {} : { ":prev": prevDate }),
        },
      }),
    );
    return true;
  } catch (e) {
    // ConditionalCheckFailedException ＝ 条件に合わなかった（ほかの提出が先に書いた）
    if ((e as { name?: string }).name === "ConditionalCheckFailedException") return false;
    throw e;
  }
}

/**
 * 「今日、学習した」ことを記録し、連続学習日数を更新する。
 *
 * @param sub 本人の sub（画面から届いた値ではなく、requireSub で取り出したもの）
 * @param now 解答を保存した時刻（日本の日付に直して使う）
 */
export async function recordStudyDay(sub: string, now: Date): Promise<void> {
  const today = jstDate(now);
  // 最初の1回と、ほかの提出と重なったときの読み直しの1回、合わせて2回まで試す
  for (let i = 0; i < 2; i++) {
    const prev = await readStreak(sub);
    // 今日すでに記録済みなら、書く必要はない（同じ日に何回解いても増やさない）
    if (prev?.lastStudyDate === today) return;
    if (await writeStreak(sub, prev?.lastStudyDate ?? null, nextStreak(prev, today))) return;
  }
  // 2回とも重なるのは、ほぼありえない。続けても同じなので、記録はあきらめてログに残す
  console.warn("連続学習日数を更新できませんでした（ほかの提出と重なったため）");
}

/**
 * recordStudyDay を呼び、失敗しても例外を投げない版（ファイル先頭の「失敗しても…」）。
 * ログには利用者の情報（sub など）を出さず、エラーの名前だけを出す。
 *
 * @param sub 本人の sub
 * @param now 解答を保存した時刻
 */
export async function recordStudyDaySafely(sub: string, now: Date): Promise<void> {
  try {
    await recordStudyDay(sub, now);
  } catch (e) {
    console.error("連続学習日数の更新に失敗しました", (e as { name?: string }).name ?? "unknown");
  }
}
