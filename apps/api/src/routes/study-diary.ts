/*
  ================================================================
  学習日記を読む・保存する（Cloudflare 移行の CF-4。もとは M15。docs/spec/03-features.md 11章）
  ================================================================
  今の Lambda を、D1 に書き直したものです。
    - getStudyDiary  （apps/fe/amplify/functions/get-study-diary/handler.ts）
    - saveStudyDiary （apps/fe/amplify/functions/save-study-diary/handler.ts）
    - 2つが使っていた表の読み書き（apps/fe/amplify/functions/_lib/study-diary-db.ts）
  amplify は移行のあとに消すので、_lib の部品は import せず、このファイルの中に D1 向けに書き直しています。

  操作（名前は今の AppSync の操作の名前と同じ。apps/fe/amplify/data/resource.ts）：
    POST /v1/getMyStudyDiary … 本人の1か月分の日記と、その月の日ごとの「解いた数・正解の数」を返す
      受け取るもの：{ month: "YYYY-MM" }（今月から、365日前を含む月まで）
      返すもの　　：{ month, entries, daily }（apps/fe/shared/study-diary.ts の StudyDiaryMonth）
    POST /v1/saveStudyDiary  … 本人のその日の日記を丸ごと置き換える（全部空なら消す）
      受け取るもの：{ date: "YYYY-MM-DD", minutes, mood, memo }
      返すもの　　：保存したあとの日記（DiaryEntry）。消したときは null
    どちらもログインが必要です（ゲストは 401）。
    Lambda の名前は getStudyDiary ですが、AppSync の操作の名前は getMyStudyDiary なので、こちらに合わせています
    （モデル StudyDiary を作ると、Amplify が getStudyDiary という名前の読み込みを自動で作るため、ぶつからないように
    名前を変えていた。data/resource.ts の説明）。

  ■ 「その日に解いた問題」は表示のたびに求める
    日記の表には写さず、全部の試験の解答の記録（AnswerHistory・AifAnswerHistory・CertAnswerHistory。2026-12-14 から。
    日記は入口のマイページにも出すので、どの試験を解いた日も数える）を、索引 (userId, answeredAt) を使って
    「その月の日本の 0:00 から、次の月の日本の 0:00 の前まで」の範囲で読んで数えます。
    日記を書いたあとに解いた分も反映され、日記と解答の記録で数字がずれたり、二重に持ったりしないためです。
    索引（インデックス）＝ 表の行を、ある項目の順に並べた目次。目次があると、全部の行を読まずに範囲だけを探せます。

  ■ 丸ごと置き換える（保存）
    時間・気分・メモは「いつも全部送る」決まりで、その日の日記を丸ごと置き換えます。
    送らなかった項目（undefined）も null と同じに扱い、前に書いた値は残しません。
    全部空なら、その日の日記を消します（03-features.md 11-6 の D2）。
    今の AppSync では「送らなかった」と「空にした」を区別できなかったため、この決まりにしていました。
    この API は区別できますが、画面（CF-6 で書き換える）と同じ決まりのままにしておきます。

  ■ 今の Lambda との違い（受け付ける値）
    今は AppSync の型（minutes は Int、mood・memo は String）が、Lambda の前で値の形をふるい分けていました。
    この API には型のふるい分けがないので、形の確かめは全部 parseDiaryInput が受け持ちます。そのため、
      - 時間 1.5 は、AppSync の型のエラーではなく、parseDiaryInput の「小数は使えません」の 400 になります
      - 時間を "30" のような数字だけの文字で送っても受け付けます（parseDiaryInput が画面の入力欄の値のために
        受け付ける形で、数に直してから保存するので、表に入る値は今と同じです）
    断る値・保存される値の範囲は、今と変わりません。

  ■ 1人1日1件
    日記の id は "<利用者の ID>#<日付>"（shared の diaryId）で、表にも UNIQUE (userId, date) があります。
    同じ日をもう一度保存すると、新しい行は増えず、その行が書き換わります（INSERT … ON CONFLICT DO UPDATE）。

  ■ セキュリティ
    - だれの日記かは、ログインの印から取り出した ID（userIdOf）だけで決めます。本文の userId や id は使いません。
      使うと、他人を名乗って、その人の日記を読んだり書き換えたりできてしまうためです（CLAUDE.md のルール2）。
    - 入力は shared の parseDiaryInput・parseMonth で必ず確かめます。画面でも同じ関数で確かめていますが、
      API は画面を通さずに直接呼べるので、サーバーでも確かめないと、範囲の外の値を保存されてしまいます。
      1つでも範囲の外があれば、何も保存せずに 400 を返します（先に確かめてから書くため）。
    - SQL には値をつなげて書かず、必ず ? と bind で渡します（SQL インジェクションを防ぐため。lib/db.ts の説明）。
    - ログには利用者の ID もメモも出しません（メモは本人だけが見る日記で、ほかの人に見せるものではないため）。
*/

import { Hono } from "hono";

import {
  diaryId,
  monthRange,
  parseDiaryInput,
  parseMonth,
  summarizeAnswersByDay,
  toDiaryEntry,
  type DiaryEntry,
  type DiaryInput,
  type StudyDiaryMonth,
} from "../../../fe/shared/study-diary";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso, toBool } from "../lib/db";
import { ApiError, userInput } from "../lib/errors";
import { readBody } from "../lib/request";

export const studyDiaryRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------
// 表の読み書き（今の _lib/study-diary-db.ts を D1 に書き直したもの）
// ---------------------------------------------------------------

/** 日記の表の1行のうち、画面に返すのに使う項目 */
type DiaryRow = {
  date: string;
  minutes: number | null;
  mood: string | null;
  memo: string | null;
  updatedAt: string;
};

/**
 * 表の1行を、画面に返す形（DiaryEntry）に直す。
 * shared の toDiaryEntry は、値のない項目を null にそろえる関数です（DynamoDB の項目に合わせて作ったもの）。
 * D1 では値のない項目が NULL で届くので、そのまま渡せます。
 *
 * @param row 表から読んだ1行
 * @returns DiaryEntry
 */
function rowToEntry(row: DiaryRow): DiaryEntry {
  return toDiaryEntry(row as unknown as Record<string, unknown>);
}

/**
 * 本人の日記のうち、日付が firstDate〜lastDate（両端を含む）のものをすべて読む。
 * "YYYY-MM-DD" は文字の順がそのまま日付の順なので、文字のまま BETWEEN（両端を含む範囲）で比べられます。
 * 表の UNIQUE (userId, date) が索引も兼ねるので、本人のその月の行だけを探して読めます。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの。画面から届いた値は使わない）
 * @param firstDate 最初の日 "YYYY-MM-DD"
 * @param lastDate 最後の日 "YYYY-MM-DD"
 * @returns 日記（日付の古い順）
 */
async function listDiaryEntries(
  db: D1Database,
  userId: string,
  firstDate: string,
  lastDate: string,
): Promise<DiaryEntry[]> {
  const { results } = await db
    .prepare(
      `SELECT date, minutes, mood, memo, updatedAt FROM StudyDiary
       WHERE userId = ? AND date BETWEEN ? AND ?
       ORDER BY date`,
    )
    .bind(userId, firstDate, lastDate)
    .all<DiaryRow>();
  return results.map(rowToEntry);
}

/**
 * 本人の解答の記録のうち、answeredAt が fromIso 以上・toIso より前のものを読む。
 * 日ごとの数を数えるのに要るのは「いつ解いたか」と「正解か」だけなので、その2つの項目だけを読みます
 * （読む量を減らすため）。answeredAt は new Date().toISOString() で書いた UTC の時刻なので、
 * 文字の順がそのまま時刻の順になり、文字のまま範囲を比べられます。
 *
 * DynamoDB の BETWEEN は両端を含むので、今の Lambda は「toIso の1ミリ秒前（lastIso）まで」で読んでいました。
 * SQL では「< toIso」と書けるので、そのまま「次の月の日本の 0:00 の前まで」を表せます。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param fromIso 範囲の始まり（含む。その月の日本の 0:00 を UTC で表したもの）
 * @param toIso 範囲の終わり（含まない。次の月の日本の 0:00）
 * @returns { answeredAt, correct } の一覧
 */
async function listAnswerTimes(
  db: D1Database,
  userId: string,
  fromIso: string,
  toIso: string,
): Promise<{ answeredAt: string; correct: boolean; exam: string }[]> {
  /*
    2026-12-14 から、全部の試験の解答の記録を合わせて数える（開発者の決定「入口にも出す。解いた数は全部の試験を合わせて」）。
      AnswerHistory     … 基本情報
      AifAnswerHistory  … AWS AI
      CertAnswerHistory … CLF・SAA・AIB・支援士・G検定（exam の列で分かれている）
    UNION ALL ＝ いくつかの SELECT の結果を、重なりを取りのぞかずに1つにつなげる書き方（同じ時刻の答えも別々に数えるため）。
    3つとも userId と answeredAt の索引があるので、本人のその月の行だけを探して読めます。
    ? は3回分あるので、?1・?2・?3 の番号で同じ値を使い回します。
    exam の列（どの試験か）も一緒に読み、試験ごとの内わけを作ります（2026-12-14 開発者の依頼「解いた数は試験ごとに」）。
    基本情報・AWS AI の表には exam の列がないので、'fe'・'aif' の決まった文字を入れます。
  */
  const { results } = await db
    .prepare(
      `SELECT answeredAt, correct, 'fe' AS exam FROM AnswerHistory WHERE userId = ?1 AND answeredAt >= ?2 AND answeredAt < ?3
       UNION ALL
       SELECT answeredAt, correct, 'aif' AS exam FROM AifAnswerHistory WHERE userId = ?1 AND answeredAt >= ?2 AND answeredAt < ?3
       UNION ALL
       SELECT answeredAt, correct, exam FROM CertAnswerHistory WHERE userId = ?1 AND answeredAt >= ?2 AND answeredAt < ?3`,
    )
    .bind(userId, fromIso, toIso)
    .all<{ answeredAt: string; correct: number; exam: string }>();
  // 表の correct は 0・1（SQLite には真偽の型がないため）なので、真偽値に直す
  return results.map((r) => ({ answeredAt: r.answeredAt, correct: toBool(r.correct) === true, exam: r.exam }));
}

/**
 * その日の日記を丸ごと置き換える（なければ作る）。
 *
 * INSERT … ON CONFLICT (id) DO UPDATE ＝「行を作る。ただし同じ id の行がもうあれば、その行を書き換える」。
 *   - 時間・気分・メモは、送られてきた値（null も含めて）で置き換えます。null を入れると「書いていない」に戻ります
 *     （前に書いた値を残さないため）。
 *   - createdAt は、書き換えのときは変えません（最初に作った時刻のまま）。
 *   - WHERE StudyDiary.userId = excluded.userId は「今ある行が本人のものなら書き換える」という条件です
 *     （excluded ＝ 作ろうとした新しい行の値）。id に本人の ID が入っているので、ほかの人の日記に当たることは
 *     ふつうありませんが、万一のときにも他人の行を書き換えないための、念のための守りです
 *     （今の Lambda の ConditionExpression "attribute_not_exists(id) OR userId = :sub" と同じ役目）。
 * RETURNING ＝ 書いたあとの行を、結果として返してもらう指定（読み直さずに画面へ返せる）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param input parseDiaryInput で確かめた値（isEmpty でないもの）
 * @param now 今の時刻
 * @returns 保存したあとの日記
 * @throws ApiError(409) 条件に合わず書けなかった（他人の行に当たった）とき
 */
async function putDiaryEntry(db: D1Database, userId: string, input: DiaryInput, now: Date): Promise<DiaryEntry> {
  const at = nowIso(now);
  const row = await db
    .prepare(
      `INSERT INTO StudyDiary (id, userId, date, minutes, mood, memo, createdAt, updatedAt)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)
       ON CONFLICT (id) DO UPDATE SET
         minutes   = excluded.minutes,
         mood      = excluded.mood,
         memo      = excluded.memo,
         updatedAt = excluded.updatedAt
       WHERE StudyDiary.userId = excluded.userId
       RETURNING date, minutes, mood, memo, updatedAt`,
    )
    .bind(diaryId(userId, input.date), userId, input.date, input.minutes, input.mood, input.memo, at)
    .first<DiaryRow>();
  // 条件（本人の行か）に合わず書き換えなかったときは、RETURNING の行がなく null になる
  if (!row) throw new ApiError(409, "日記を保存できませんでした");
  return rowToEntry(row);
}

/**
 * その日の日記を消す（時間・気分・メモが全部空で保存したとき）。
 * もともとないときに消しても、エラーにはなりません（消す行が0件になるだけ）。
 * userId も条件に入れるのは putDiaryEntry と同じ理由です（本人のものでない行は消さない）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param date 日本の日付 "YYYY-MM-DD"
 */
async function deleteDiaryEntry(db: D1Database, userId: string, date: string): Promise<void> {
  await db
    .prepare("DELETE FROM StudyDiary WHERE id = ? AND userId = ?")
    .bind(diaryId(userId, date), userId)
    .run();
}

// ---------------------------------------------------------------
// 操作
// ---------------------------------------------------------------

/**
 * getMyStudyDiary：本人の1か月分の日記と、日ごとの解いた問題の記録を返す。
 *   1. だれの分かは、ログインの印だけで決める（ゲストなら 401）
 *   2. 読む月を確かめる（範囲の外なら 400）。その月の日付と時刻の範囲を求める
 *   3. 日記と解答の記録を読む
 *   4. 日ごとにまとめて返す
 *
 * 受け取る値：本文の month（"YYYY-MM"）
 * 返す値　　：StudyDiaryMonth（{ month, entries, daily }）
 */
studyDiaryRoutes.post("/getMyStudyDiary", async (c) => {
  // 1.
  const userId = userIdOf(c);
  const body = await readBody(c);

  // 2.
  const month = userInput(() => parseMonth(body.month, new Date()));
  const range = monthRange(month);

  // 3. 2つは関係なく読めるので、Promise.all で同時に読んで待つ時間を短くする
  //    （Promise.all ＝ いくつかの「あとで終わる処理」を同時に始め、全部が終わるのを待つ書き方）
  const [entries, answers] = await Promise.all([
    listDiaryEntries(c.env.DB, userId, range.firstDate, range.lastDate),
    listAnswerTimes(c.env.DB, userId, range.fromIso, range.toIso),
  ]);

  // 4. 念のため、その月の日付だけを残す（範囲の端の記録が、ほかの月に数えられないように）
  const daily = summarizeAnswersByDay(answers).filter((d) => d.date.startsWith(month));

  const result: StudyDiaryMonth = { month, entries, daily };
  return c.json(result);
});

/**
 * saveStudyDiary：その日の日記を保存（全部空なら削除）して、保存したあとの日記を返す。
 *   1. だれの日記かは、ログインの印だけで決める（ゲストなら 401）
 *   2. 入力を確かめる。範囲の外なら 400 で、何も保存しない
 *   3. 全部空なら消して null を返す。そうでなければ丸ごと置き換える
 *
 * 受け取る値：本文の { date, minutes, mood, memo }（userId・id などがあっても使わない）
 * 返す値　　：保存したあとの DiaryEntry。消したときは null
 */
studyDiaryRoutes.post("/saveStudyDiary", async (c) => {
  // 1.
  const userId = userIdOf(c);
  const body = await readBody(c);
  const now = new Date();

  // 2. parseDiaryInput には、使う4つの項目だけを渡す（ほかの項目が混ざっても関係しないことを、形の上でもはっきりさせる）
  const input = userInput(() =>
    parseDiaryInput({ date: body.date, minutes: body.minutes, mood: body.mood, memo: body.memo }, now),
  );

  // 3.
  if (input.isEmpty) {
    await deleteDiaryEntry(c.env.DB, userId, input.date);
    return c.json(null);
  }
  return c.json(await putDiaryEntry(c.env.DB, userId, input, now));
});
