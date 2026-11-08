/*
  ================================================================
  セット（1回分の問題の組）を読み込む関数（M1 の仮のセット）
  ================================================================
  M1 では、既存リポジトリの12セット（お試し・5問ミニテスト・本番形式）を、仮のセットとして使います。
  セットの中身は、取り込みのときに作った content/questions/legacy-map.json にあります。
  M3 で、問題プールから模擬試験10セット・練習30セットを作り直し、置き換えます。

  仮のセットの扱い（開発者が決めたもの。中身は shared/legacy-sets.ts）：
    本番形式（20問）       … 模擬試験（mock）として、1000点換算で採点する
    5問ミニテスト・お試し … 練習（practice）として、正解数／5 で採点する
    無料のセット           … お試しと本番形式 第1回（M2 から。ほかは有料会員のみ）

  サーバー側でだけ使います（ファイルを直接読むため。"server-only"）。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

import type { ExamMode } from "../../shared/grading";
import { isFreeLegacySet, legacyModeOf } from "../../shared/legacy-sets";
import type { Category } from "../../shared/types/question";
import { getQuestionBody } from "./questions";

/** セットのまとまり（一覧で見出しを分けるのに使う） */
export type SetGroup = "sample" | "mini" | "full";

/** まとまりごとの見出しと説明。並び順もこの順にする */
export const SET_GROUPS: { id: SetGroup; title: string; description: string }[] = [
  { id: "sample", title: "お試し", description: "まずは5問で、画面の使い方に慣れましょう。" },
  { id: "mini", title: "5問ミニテスト", description: "アルゴリズム4問・セキュリティ1問の短い練習です。" },
  { id: "full", title: "本番形式", description: "本番と同じ20問・100分の模擬試験です。" },
];

/** 画面で使うセットの情報 */
export type ExamSetInfo = {
  id: string; //            例："full-01"
  group: SetGroup;
  mode: ExamMode; //        採点の仕方（模擬試験か練習か）
  title: string; //         例："本番形式 第1回"
  minutes: number; //       標準の試験時間（分）
  questionIds: string[]; // 出題順の問題ID
  isFree: boolean; //       無料のセットか（有料セットはサーバーで権利を確かめる）
};

/*
  legacy-map.json の形のルール（zod）。
  読み込んだ JSON をそのまま信じず、形を確かめてから使います。
*/
const legacyMapSchema = z.object({
  sets: z.array(
    z.object({
      id: z.string(),
      group: z.enum(["sample", "mini", "full"]),
      title: z.string(),
      minutes: z.number().int().positive(),
      questionIds: z.array(z.string()).min(1),
    }),
  ),
});

/*
  ファイルを読むのは、このファイルが最初に読み込まれたときの1回だけにします（モジュールの一番外で読む）。
  セットの中身は利用者によって変わらないので、毎回読み直す必要がないためです。
  Next.js の Cache Components でも、このように一番外で読んだ値は「いつも同じ値」として扱われます。
*/
const LEGACY_MAP_FILE = path.join(process.cwd(), "content", "questions", "legacy-map.json");
const ALL_SETS: ExamSetInfo[] = legacyMapSchema
  .parse(JSON.parse(fs.readFileSync(LEGACY_MAP_FILE, "utf8")))
  .sets.map((s) => ({ ...s, mode: legacyModeOf(s.group), isFree: isFreeLegacySet(s.id) }));

/** すべてのセットを返す（legacy-map.json の順） */
export function getAllSets(): ExamSetInfo[] {
  return ALL_SETS;
}

/**
 * セットを1つ返す。
 *
 * @param setId セットのID。画面や Server Action から来た値なので、信じずに一覧と照らし合わせる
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
