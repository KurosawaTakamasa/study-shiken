/*
  ================================================================
  Lambda getStudyDiary：本人の学習日記の1か月分を返す（M15。docs/spec/03-features.md 11-3・11-4）
  画面からは、GraphQL の操作 getMyStudyDiary として呼ばれます（名前がちがう理由は amplify/data/resource.ts）。
  ================================================================
  だれが呼べるか：ログインしている人（本人の分だけ）
  受け取るもの：month … "YYYY-MM"（今月から、365日前を含む月まで）
  返すもの：{ month, entries, daily }（shared/study-diary.ts の StudyDiaryMonth）
    entries … その月の日記（書いた日だけ。日付の順）
    daily   … その月の、問題を解いた日ごとの「解いた数・正解の数」（解いた日だけ。日付の順）

  ■ 「その日に解いた問題」は表示のたびに求める
    日記には写さず、AnswerHistory（1問ごとの解答の記録）を、userId ＋ answeredAt の索引で
    「その月の日本の 0:00 から、次の月の日本の 0:00 の前まで」の範囲で読んで数えます。
    日記を書いたあとに解いた分も反映され、日記と解答の記録で数字がずれたり、二重に持ったりしないためです。

  ■ セキュリティ
    だれの日記を読むかは、ログイン情報（sub）だけで決めます（画面から userId を受け取らない）。
    この関数に付けている権限は、StudyDiary と AnswerHistory を「読む」ことだけです（amplify/backend.ts）。
*/

import { monthRange, parseMonth, summarizeAnswersByDay, type StudyDiaryMonth } from "../../../shared/study-diary";
import type { Schema } from "../../data/resource";
import { requireSub } from "../_lib/identity";
import { listAnswerTimes, listDiaryEntries } from "../_lib/study-diary-db";

/**
 * 本人の1か月分の日記と、日ごとの解いた問題の記録を返す。
 *
 * @param event AppSync から届く情報。event.arguments.month に読む月が入っている
 * @returns StudyDiaryMonth
 */
export const handler: Schema["getMyStudyDiary"]["functionHandler"] = async (event) => {
  // 1. だれの分かは、ログイン情報（sub）だけで決める（ゲストならここでエラー）
  const sub = requireSub(event.identity);

  // 2. 読む月を確かめる（範囲の外ならエラー）。その月の日付と時刻の範囲を求める
  const month = parseMonth(event.arguments.month, new Date());
  const range = monthRange(month);

  // 3. 日記と解答の記録を読む。2つは関係なく読めるので、Promise.all で同時に読んで待つ時間を短くする
  const [entries, answers] = await Promise.all([
    listDiaryEntries(sub, range.firstDate, range.lastDate),
    listAnswerTimes(sub, range.fromIso, range.lastIso),
  ]);

  // 4. 日ごとにまとめる。念のため、その月の日付だけを残す（範囲の端の記録が、ほかの月に数えられないように）
  const daily = summarizeAnswersByDay(answers).filter((d) => d.date.startsWith(month));

  const result: StudyDiaryMonth = { month, entries, daily };
  return result;
};
