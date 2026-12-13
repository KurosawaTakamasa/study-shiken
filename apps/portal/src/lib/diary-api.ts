/*
  ================================================================
  入口のマイページの「学習日記」が呼ぶ API（2026-12-14 開発者の依頼「勉強日記的なものがつけられるようにして」）
  ================================================================
  決めたこと（2026-12-14 開発者の回答）：「入口にも出す」。基本情報のサイトにある学習日記を、入口のマイページにも出します。
  日記は1日1つで、どのサイトでも同じ（同じ表 StudyDiary を読み書きする）。
  「その日に解いた数」は、全部の試験を合わせて数えます（API の getMyStudyDiary。apps/api/src/routes/study-diary.ts）。

  中身は基本情報のサイトの apps/fe/src/lib/api.ts の fetchStudyDiary・saveStudyDiary と同じです。
  入口の画面の部品（src/components/diary/）は、基本情報のサイトの部品（apps/fe/src/components/diary/）を写したもので、
  「@/lib/api」のかわりに、このファイルを読みます（入口と基本情報のサイトでは「@/」の指す場所が違うため）。

  ■ セキュリティ（CLAUDE.md のルール2）
    だれの日記かは、API がログインの印（cookie）で決めます。画面から利用者の ID は送らないので、他人の日記は読めません。
*/

import { ApiCallError, callApi } from "@study-shiken/ui/api/client";

import type { DiaryEntry, StudyDiaryMonth } from "../../../fe/shared/study-diary";

/**
 * 本人の学習日記の1か月分と、その月の日ごとの「解いた問題の数・正解の数」を読む。
 *
 * @param month "YYYY-MM"（今月から、365日前を含む月まで。範囲の外ならサーバーがエラーにする）
 * @returns その月の日記と、日ごとの解いた数
 * @throws ApiCallError API がエラーを返したとき
 */
export async function fetchStudyDiary(month: string): Promise<StudyDiaryMonth> {
  return callApi<StudyDiaryMonth>("getMyStudyDiary", { month });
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
