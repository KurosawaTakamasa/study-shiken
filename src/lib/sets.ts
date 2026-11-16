/*
  ================================================================
  セット（1回分の問題の組）を読み込む関数
  ================================================================
  M3 から、セットは問題プールから組んだ「模擬試験」と「練習」です。
  中身は scripts/build-sets.ts が作った content/sets/sets.json にあり、
  DB の ExamSet にも同じものが入っています（scripts/seed.ts）。

  画面はこのファイル（sets.json）から一覧や開始画面を作り、DB は Lambda が出題や採点に使います。
  どちらも同じ sets.json から作るので、画面とサーバーで、セットの中身が食い違うことはありません。
  sets.json の isFree（無料のセットか）は、有料プランがあったころの値です。2026-11-16 からはすべて無料なので、使っていません。

  サーバー側でだけ使います（ファイルを直接読むため。"server-only"）。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { ExamMode } from "../../shared/grading";
import type { BuiltSet } from "../../shared/set-builder";
import { setsFileSchema } from "../../shared/types/set-schema";
import type { Category } from "../../shared/types/question";
import { getQuestionBody } from "./questions";

/** 画面で使うセットの情報（sets.json の1件と同じ形） */
export type ExamSetInfo = BuiltSet;

/** モードごとの一覧ページの見出しと説明 */
export const MODE_PAGES: Record<ExamMode, { title: string; href: string; description: string }> = {
  mock: {
    title: "模擬試験",
    href: "/mock",
    description: "本番と同じ20問（アルゴリズム16問・セキュリティ4問）・100分で解きます。1000点満点で採点します。",
  },
  practice: {
    title: "練習",
    href: "/practice",
    description: "5問（アルゴリズム4問・セキュリティ1問）の短い練習です。時間の制限はありません。",
  },
};

/*
  ファイルを読むのは、このファイルが最初に読み込まれたときの1回だけにします（モジュールの一番外で読む）。
  セットの中身は利用者によって変わらないので、毎回読み直す必要がないためです。
  Next.js の Cache Components でも、このように一番外で読んだ値は「いつも同じ値」として扱われます。
  読み込んだ JSON は、zod のスキーマ（setsFileSchema）で形を確かめてから使います。
*/
const SETS_FILE = path.join(process.cwd(), "content", "sets", "sets.json");
const ALL_SETS: ExamSetInfo[] = setsFileSchema.parse(JSON.parse(fs.readFileSync(SETS_FILE, "utf8"))).sets;

/** すべてのセットを返す（模擬試験 → 練習、それぞれ第1回から） */
export function getAllSets(): ExamSetInfo[] {
  return ALL_SETS;
}

/**
 * あるモードのセットだけを返す。
 *
 * @param mode "mock"（模擬試験）か "practice"（練習）
 */
export function getSetsByMode(mode: ExamMode): ExamSetInfo[] {
  return ALL_SETS.filter((s) => s.mode === mode);
}

/**
 * セットを1つ返す。
 *
 * @param setId セットのID。画面の URL から来た値なので、信じずに一覧と照らし合わせる
 * @returns セットの情報。なければ undefined
 */
export function getSet(setId: string): ExamSetInfo | undefined {
  return ALL_SETS.find((s) => s.id === setId);
}

/**
 * セットの構成（分野ごとの問題数）を数える。開始画面の「アルゴリズム○問・セキュリティ○問」に使う。
 * 問題本文の分野（category）だけを見るので、正解・解説は読まない。
 *
 * @param set セット
 * @returns 分野ごとの問題数。例：{ algorithm: 16, security: 4 }
 */
export function countByCategory(set: ExamSetInfo): Record<Category, number> {
  const counts: Record<Category, number> = { algorithm: 0, security: 0 };
  for (const id of set.questionIds) {
    const body = getQuestionBody(id);
    if (body) counts[body.category] += 1;
  }
  return counts;
}

/**
 * 標準の試験時間を、画面に出す文字にする。
 *
 * @param minutes 分。null なら制限なし
 * @returns 例："100分"、"制限なし"
 */
export function minutesLabel(minutes: number | null): string {
  return minutes === null ? "制限なし" : `${minutes}分`;
}
