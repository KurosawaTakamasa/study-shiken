/*
  ================================================================
  連続学習日数（UserStats）を読む・書く（Cloudflare 移行の CF-2）
  ================================================================
  今の Lambda の部品 apps/fe/amplify/functions/_lib/streak.ts を、DynamoDB から D1 に書き直したものです。
  計算そのものは今までどおり apps/fe/shared/streak.ts の nextStreak（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む・DB に書く」だけを受け持ちます。
  解答を保存する操作（提出・1問ずつ）が、最後に recordStudyDaySafely を呼びます（試験をまたいで1つ）。

  ■ 条件つきの書き込み（楽観的ロック ＝「読んだときから変わっていなければ書く」という、ぶつかりの防ぎ方）
    「読む → 計算 → 書く」の間に、同じ人の別の提出（2つのタブなど）が先に書くことがあります。
    そのまま書くと、2回分を数えたり、新しい値を古い値で上書きしたりするおそれがあります。
    そこで、書く SQL に「lastStudyDate が読んだときと同じなら」という条件（WHERE）を付けます。
    条件に合わなければ1行も書き換わらない（meta.changes が 0）ので、読み直してもう一度だけ計算します。
    DynamoDB の ConditionExpression と同じ考え方です。

  ■ 失敗しても、解答の保存は失敗にしない
    連続日数は「おまけ」の表示で、解答の記録が本体です。ここで失敗しても「提出できませんでした」と返すと、
    利用者は解答が消えたと思ってしまいます。そこで recordStudyDaySafely は、例外を受け止めてログにだけ残します。
*/

import { jstDate } from "../../../fe/shared/date";
import { nextStreak, type StreakState } from "../../../fe/shared/streak";
import { nowIso } from "./db";

/**
 * 本人の UserStats から、連続学習日数の値を読む。
 *
 * @param db D1 のデータベース（env.DB）
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 保存されている値。まだ解いたことがなければ null
 */
export async function readStreak(db: D1Database, userId: string): Promise<StreakState | null> {
  // 誤り報告の制限の値など、ほかの項目は読まない（要るものだけを読む）
  const row = await db
    .prepare("SELECT currentStreak, longestStreak, lastStudyDate FROM UserStats WHERE id = ?")
    .bind(userId)
    .first<{ currentStreak: number | null; longestStreak: number | null; lastStudyDate: string | null }>();
  // UserStats はあっても（誤り報告だけした人など）、まだ解いたことがなければ lastStudyDate がない
  if (!row?.lastStudyDate) return null;
  return {
    currentStreak: row.currentStreak ?? 0,
    longestStreak: row.longestStreak ?? 0,
    lastStudyDate: row.lastStudyDate,
  };
}

/**
 * 連続学習日数の値を書く。読んだときから lastStudyDate が変わっていないときだけ書く。
 * UserStats がまだなければ作る。
 *
 * INSERT … ON CONFLICT(id) DO UPDATE … WHERE ＝「行がなければ作り、あれば（id がぶつかったら）条件に合うときだけ書き換える」。
 * `lastStudyDate IS ?` の IS は、NULL どうしも「同じ」とみなす比べ方です（= では NULL どうしが同じにならないため）。
 *
 * @returns 書けたら true、ほかの提出が先に書いていて書けなかったら false
 */
async function writeStreak(
  db: D1Database,
  userId: string,
  prevDate: string | null,
  next: StreakState,
): Promise<boolean> {
  const now = nowIso();
  const res = await db
    .prepare(
      `INSERT INTO UserStats (id, userId, currentStreak, longestStreak, lastStudyDate, createdAt, updatedAt)
       VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT (id) DO UPDATE SET
         currentStreak = excluded.currentStreak,
         longestStreak = excluded.longestStreak,
         lastStudyDate = excluded.lastStudyDate,
         updatedAt = excluded.updatedAt
       WHERE UserStats.lastStudyDate IS ?6`,
    )
    .bind(userId, next.currentStreak, next.longestStreak, next.lastStudyDate, now, prevDate)
    .run();
  // 作った・書き換えた行の数。条件に合わなければ 0
  return res.meta.changes === 1;
}

/**
 * 「今日、学習した」ことを記録し、連続学習日数を更新する。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（画面から届いた値ではなく、ログインの印から取り出したもの）
 * @param now 解答を保存した時刻（日本の日付に直して使う）
 */
export async function recordStudyDay(db: D1Database, userId: string, now: Date): Promise<void> {
  const today = jstDate(now);
  // 最初の1回と、ほかの提出と重なったときの読み直しの1回、合わせて2回まで試す
  for (let i = 0; i < 2; i++) {
    const prev = await readStreak(db, userId);
    // 今日すでに記録済みなら、書く必要はない（同じ日に何回解いても増やさない）
    if (prev?.lastStudyDate === today) return;
    if (await writeStreak(db, userId, prev?.lastStudyDate ?? null, nextStreak(prev, today))) return;
  }
  // 2回とも重なるのは、ほぼありえない。続けても同じなので、記録はあきらめてログに残す
  console.warn("連続学習日数を更新できませんでした（ほかの提出と重なったため）");
}

/**
 * recordStudyDay を呼び、失敗しても例外を投げない版（ファイル先頭の「失敗しても…」）。
 * ログには利用者の情報（ID など）を出さず、エラーの名前だけを出す。
 */
export async function recordStudyDaySafely(db: D1Database, userId: string, now: Date): Promise<void> {
  try {
    await recordStudyDay(db, userId, now);
  } catch (e) {
    console.error("連続学習日数の更新に失敗しました", (e as { name?: string }).name ?? "unknown");
  }
}
