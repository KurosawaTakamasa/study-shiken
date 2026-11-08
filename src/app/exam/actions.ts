"use server";
/*
  ================================================================
  解答画面から呼ぶサーバー側の処理（Server Actions）
  ================================================================
  "use server" をファイルの先頭に書くと、このファイルの関数は「サーバーで動く関数」になります。
  画面（ブラウザ）からふつうの関数のように呼べますが、実際には裏で通信（POST）が行われ、
  処理はサーバーで行われます。正解・解説のファイルを読むのはサーバーだけなので、
  採点もここで行います（CLAUDE.md の「絶対に守るルール」1）。

  注意：この関数は、画面のボタンからだけでなく、だれでも直接 POST で呼べます。
  そのため、受け取った値（セットIDや解答）は、必ず形と中身を確かめてから使います。

  M2 で、この役割は Lambda（getSet / submitGuestAttempt など）に置き換わります。
*/

import { z } from "zod";

import { grade, type GradingItem } from "../../../shared/grading";
import { CHOICES, type Choice, type QuestionBody, type QuestionKey } from "../../../shared/types/question";
import { getQuestionKey } from "@/lib/question-keys";
import { getQuestionBody } from "@/lib/questions";
import { getSet, type ExamSetInfo } from "@/lib/sets";
import type { ExamSetForClient, GuestResult } from "@/types/exam";

/** セットの問題本文を、出題順にすべて読む。1問でも欠けていればエラー（データの誤り） */
function loadBodies(set: ExamSetInfo): QuestionBody[] {
  return set.questionIds.map((id) => {
    const body = getQuestionBody(id);
    if (!body) throw new Error(`問題 ${id} の本文がありません`);
    return body;
  });
}

/**
 * 解答画面で使う、セットの問題本文を返す。
 * 返すのは本文だけで、正解・解説は含めない。
 *
 * @param setId セットのID
 * @returns セットの情報と問題本文。セットがなければ null
 */
export async function getExamSet(setId: unknown): Promise<ExamSetForClient | null> {
  if (typeof setId !== "string") return null;
  const set = getSet(setId);
  if (!set) return null;
  return {
    id: set.id,
    title: set.title,
    mode: set.mode,
    minutes: set.minutes,
    bodies: loadBodies(set),
  };
}

/** 解答の形のルール：「ア」〜「コ」か null（未解答）の配列 */
const answersSchema = z.array(z.enum(CHOICES).nullable());

/**
 * ゲストの解答を採点し、結果と正解・解説を返す（M1 では全員がゲスト扱い）。
 *
 * 受け取るのは「セットID」と「解答」だけです。どの問題を採点するかは、
 * サーバーがセットIDから決めます（画面から問題IDの一覧を受け取ると、
 * 好きな問題の正解を聞き出せてしまうため。docs/spec/02-data-model.md 2-4）。
 *
 * @param setId セットのID
 * @param answers 出題順の解答（未解答は null）
 * @param durationSec かかった時間（秒）。表示に使うだけで、採点には使わない
 * @returns 採点結果と、正解・解説
 */
export async function gradeGuestAttempt(
  setId: unknown,
  answers: unknown,
  durationSec: unknown,
): Promise<GuestResult> {
  // 1. セットIDを確かめる
  if (typeof setId !== "string") throw new Error("セットIDが正しくありません");
  const set = getSet(setId);
  if (!set) throw new Error("セットが見つかりません");

  // 2. 解答の形を確かめる（記号の種類と、問題数と同じ長さか）
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success || parsed.data.length !== set.questionIds.length) {
    throw new Error("解答の形が正しくありません");
  }
  const chosen: (Choice | null)[] = parsed.data;

  // 3. 問題本文と正解・解説を読み、選んだ記号が選択肢の範囲にあるかを確かめる
  const bodies = loadBodies(set);
  chosen.forEach((c, i) => {
    if (c !== null && CHOICES.indexOf(c) >= bodies[i].optionCount) {
      throw new Error(`問${i + 1} の解答が選択肢の範囲の外です`);
    }
  });
  const keys: QuestionKey[] = set.questionIds.map((id) => {
    const key = getQuestionKey(id);
    if (!key) throw new Error(`問題 ${id} の正解・解説がありません`);
    return key;
  });

  // 4. 採点する（中身は shared/grading.ts）
  const items: GradingItem[] = bodies.map((b, i) => ({
    questionId: b.id,
    category: b.category,
    subCategory: b.subCategory,
    answer: keys[i].answer,
  }));
  const result = grade(items, chosen, set.mode);

  /*
    かかった時間は表示用。数でなければ 0 にし、極端な値は1日までにする。
    （試験時間は「制限なし」も選べるので、セットの標準の時間を上限にはできない）
  */
  const maxSec = 24 * 60 * 60;
  const seconds = typeof durationSec === "number" && Number.isFinite(durationSec) ? durationSec : 0;

  return {
    setId: set.id,
    title: set.title,
    result,
    bodies,
    keys,
    durationSec: Math.min(Math.max(0, Math.round(seconds)), maxSec),
    submittedAt: new Date().toISOString(),
  };
}
