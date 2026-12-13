/*
  ================================================================
  学習日記（M15）の部品が呼ぶ API（すべての試験のサイトで共通）
  ================================================================
  ■ いきさつ
    2026-12-14 開発者の依頼「勉強日記的なものがつけられるようにして」で、基本情報のサイトの日記を入口にも写しました。
    同じ日の依頼「基本情報のサイトの日記、他の試験にも作って。マイページの日記と全て連動するように」で、
    日記の部品をこのフォルダ（packages/ui/src/diary/）に1つにまとめ、どの試験のサイトからも同じものを使うようにしました。
    もとは apps/fe/src/lib/api.ts と apps/portal/src/lib/diary-api.ts に、同じ中身が2つありました。

  ■ どのサイトでも同じ日記
    日記（時間・気分・メモ）は1日1つで、同じ表 StudyDiary を読み書きします。どのサイトで書いても、ほかのサイトにも同じものが出ます。
    「その日に解いた数」は、API（getMyStudyDiary。apps/api/src/routes/study-diary.ts）が全部の試験の分を返します。
    試験のサイトでは、fetchStudyDiary に試験の ID を渡して、その試験の数だけにします（dailyForExam）。

  ■ セキュリティ（CLAUDE.md のルール2）
    だれの日記かは、API がログインの印（cookie）で決めます。画面から利用者の ID は送らないので、他人の日記は読めません。
*/

import { dailyForExam, type DiaryEntry, type StudyDiaryMonth } from "../../../../apps/fe/shared/study-diary";
import { ApiCallError, callApi } from "../api/client";

/**
 * 本人の学習日記の1か月分と、その月の日ごとの「解いた問題の数・正解の数」を読む。
 *
 * 試験の ID を渡すと、日ごとの数をその試験の分だけにします（試験のサイトの日記。例 "fe"・"aif"・"gk"）。
 * 渡さないと、全部の試験の合計と、試験ごとの内わけ（byExam）のまま返します（入口のマイページ）。
 * しぼるのはここ1か所だけです（二重にしぼらないように。画面の部品やサイトの api.ts ではしぼりません）。
 *
 * @param month "YYYY-MM"（今月から、365日前を含む月まで。範囲の外ならサーバーがエラーにする）
 * @param exam 試験の ID。入口のように全部の試験を出すときは渡さない
 * @returns その月の日記と、日ごとの解いた数
 * @throws ApiCallError API がエラーを返したとき
 */
export async function fetchStudyDiary(month: string, exam?: string): Promise<StudyDiaryMonth> {
  const r = await callApi<StudyDiaryMonth>("getMyStudyDiary", { month });
  return exam ? { ...r, daily: dailyForExam(r.daily, exam) } : r;
}

/** saveStudyDiary に渡す値。時間・気分・メモは、空でもいつも全部送る（その日の日記を丸ごと置き換えるため） */
export type StudyDiaryInput = {
  /** 日本の日付 "YYYY-MM-DD" */
  date: string;
  /** 勉強した時間（分。0〜1440 の整数）。空なら null */
  minutes: number | null;
  /** 気分 "good" | "normal" | "hard"。空なら null */
  mood: string | null;
  /** メモ（1000文字まで）。空なら null */
  memo: string | null;
};

/**
 * 本人のその日の日記を保存する。時間・気分・メモが全部空なら、その日の日記を消す（そのときサーバーは null を返す）。
 * 失敗したときの文の分け方は、基本情報のサイトと同じです（API が理由を返したときはその文、それ以外は通信の案内）。
 *
 * @param input 保存する値（parseDiaryInput で確かめたもの）
 * @returns 保存したあとの日記。消したときは null
 * @throws 「保存できませんでした。」のあとに続けられる文をメッセージに持つ Error
 */
export async function saveStudyDiary(input: StudyDiaryInput): Promise<DiaryEntry | null> {
  try {
    return await callApi<DiaryEntry | null>("saveStudyDiary", {
      date: input.date,
      minutes: input.minutes,
      mood: input.mood,
      memo: input.memo,
    });
  } catch (e) {
    // サーバーの不具合（500 番台）や通信の失敗（0）は、決まった案内の文にする
    if (!(e instanceof ApiCallError) || e.status === 0 || e.status >= 500) {
      throw new Error("通信の状態を確かめて、もう一度お試しください。");
    }
    // 文の終わりの「。」を1つにそろえる
    throw new Error(`${e.message.replace(/。$/, "")}。`);
  }
}
