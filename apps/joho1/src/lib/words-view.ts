/*
  ================================================================
  用語の画面で使う、小さな変換の関数
  ================================================================
  用語を覚える画面（/words/cards・/words/quiz）は、ブラウザで動く部品（"use client"）です。
  サーバーの部品からブラウザの部品へ渡したデータは、ページの中に入ってブラウザに送られます。
  出典の一覧などは覚える画面では使わないので、要る項目だけに減らして渡します（ページを軽くして、表示を速くするため）。
*/

import type { QuizWord } from "@study-shiken/joho1-core/word-quiz";
import type { Word } from "@study-shiken/joho1-core/words";

/** 覚える画面に渡す用語（要る項目だけ） */
export type StudyWord = QuizWord & Pick<Word, "reading" | "example"> & { en?: string; pitfall?: string };

/**
 * 用語を、覚える画面に渡す形に減らす。
 *
 * @param w 用語
 * @returns 要る項目だけの用語
 */
export function toStudyWord(w: Word): StudyWord {
  return {
    slug: w.slug,
    term: w.term,
    reading: w.reading,
    meaning: w.meaning,
    topics: w.topics,
    confusables: w.confusables,
    example: w.example,
    ...(w.en ? { en: w.en } : {}),
    ...(w.pitfall ? { pitfall: w.pitfall } : {}),
  };
}

/**
 * 段階（0〜3）を、画面に出すことばにする。
 *
 * @param level 段階（覚え具合がなければ undefined）
 * @returns ことば
 */
export function levelLabel(level: number | undefined): string {
  if (level === undefined) return "まだ見ていない";
  if (level === 0) return "まだ覚えていない";
  if (level >= 3) return "よく覚えている";
  return `覚えた（${level}回続けて）`;
}
