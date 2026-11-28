/*
  ================================================================
  Lambda saveStudyDiary：本人のその日の学習日記を保存する（M15。docs/spec/03-features.md 11-2）
  ================================================================
  だれが呼べるか：ログインしている人（本人の分だけ）
  受け取るもの：
    date    … 日本の日付 "YYYY-MM-DD"（今日から365日前まで）
    minutes … 勉強した時間（分。0〜1440 の整数）。空なら null
    mood    … 気分 "good" | "normal" | "hard"。空なら null
    memo    … メモ（前後の空白を除いて1000文字まで）。空なら null
  返すもの：保存したあとの日記（shared/study-diary.ts の DiaryEntry）。消したときは null

  ■ 丸ごと置き換える
    AppSync は、送らなかった引数も null として Lambda に届けるので、「送らなかった」と「空にした」を区別できません
    （update-my-settings/handler.ts の説明と同じ）。そこで、時間・気分・メモはいつも全部送ってもらい、
    その日の日記を丸ごと置き換えます。全部空なら、その日の日記を消します（03-features.md 11-6 の D2）。

  ■ セキュリティ
    - だれの日記かは、ログイン情報（sub）だけで決めます。画面から userId や id を受け取ると、
      他人を名乗って、その人の日記を書き換えられてしまうためです。
    - 入力は shared/study-diary.ts の parseDiaryInput で必ず確かめます。画面でも同じ関数で確かめていますが、
      API は画面を通さずに直接呼べるので、サーバーでも確かめないと、範囲の外の値を保存されてしまいます。
      1つでも範囲の外があれば、何も保存せずにエラーを返します（先に確かめてから書くため）。
    - ログには sub もメモも出しません（メモは本人だけが見る日記で、ほかの人に見せるものではないため）。
*/

import { parseDiaryInput, type DiaryEntry } from "../../../shared/study-diary";
import type { Schema } from "../../data/resource";
import { requireSub } from "../_lib/identity";
import { deleteDiaryEntry, putDiaryEntry } from "../_lib/study-diary-db";

/**
 * その日の日記を保存（全部空なら削除）して、保存したあとの日記を返す。
 *
 * @param event AppSync から届く情報。event.identity に「呼んだ人」、event.arguments に引数が入っている
 * @returns 保存したあとの DiaryEntry。消したときは null
 */
export const handler: Schema["saveStudyDiary"]["functionHandler"] = async (event) => {
  // 1. だれの日記かは、ログイン情報（sub）だけで決める（ゲストならここでエラー）
  const sub = requireSub(event.identity);

  // 2. 入力を確かめる。範囲の外ならここでエラーになり、何も保存しない
  const input = parseDiaryInput(event.arguments, new Date());

  // 3. 全部空なら消す。そうでなければ丸ごと置き換える
  if (input.isEmpty) {
    await deleteDiaryEntry(sub, input.date);
    return null;
  }
  const saved: DiaryEntry = await putDiaryEntry(sub, input);
  return saved;
};
