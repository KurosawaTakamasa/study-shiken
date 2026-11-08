/*
  ================================================================
  DB に投入する問題・正解・セットを選ぶ（scripts/seed.ts の中身の判断部分）
  ================================================================
  実際の書き込み（DynamoDB への通信）とは切り離した純粋な関数にして、
  seed-plan.test.ts で「本番に入れてはいけない問題が入らないこと」を単体テストしています。

  ■ 投入してよい問題（CLAUDE.md の「絶対に守るルール」6）
    本番（production）… status が reviewed か published、かつ分類が「未分類」でない問題だけ
                         （未分類の扱いは shared/types/question.ts の UNCLASSIFIED の説明）
    sandbox（開発用） … discarded（廃棄）以外はすべて。画面の確認に、まだレビュー前の問題も使うため

  ■ セット
    本番では、セットの問題が1問でも投入できないなら、投入そのものを止めます（エラー）。
    そのセットだけ黙って飛ばすと、「あるはずのセットがない」ことに気づきにくいためです。
*/

import { isFreeLegacySet, legacyModeOf, type LegacySetGroup } from "../../shared/legacy-sets";
import { UNCLASSIFIED, type QuestionBody, type QuestionKey } from "../../shared/types/question";

/** 投入先 */
export type SeedTarget = "sandbox" | "production";

/** legacy-map.json のセット1つ分 */
export type LegacySet = {
  id: string;
  group: LegacySetGroup;
  title: string;
  minutes: number;
  questionIds: string[];
};

/** DynamoDB の ExamSet に入れる項目 */
export type ExamSetSeed = {
  id: string;
  mode: "mock" | "practice";
  number: number;
  title: string;
  minutes: number;
  questionIds: string[];
  isFree: boolean;
};

/** 投入の計画（何を入れるか、何を入れないか） */
export type SeedPlan = {
  questions: QuestionBody[];
  keys: QuestionKey[];
  examSets: ExamSetSeed[];
  skipped: { id: string; reason: string }[]; // 入れなかった問題と、その理由
  errors: string[]; //                          1つでもあれば投入しない
};

/**
 * 問題を投入してよいか。
 *
 * @param body 問題本文
 * @param target 投入先
 * @returns 入れてよければ null、だめなら理由
 */
export function rejectReason(body: QuestionBody, target: SeedTarget): string | null {
  if (body.status === "discarded") return "廃棄（discarded）";
  if (target === "production") {
    if (body.status !== "reviewed" && body.status !== "published") {
      return `本番には reviewed／published だけ（今は ${body.status}）`;
    }
    if (body.subCategory === UNCLASSIFIED) return "本番には未分類の問題を入れない";
  }
  return null;
}

/**
 * 投入の計画を立てる。
 *
 * @param bodies すべての問題本文
 * @param keys すべての正解・解説
 * @param sets 仮のセット（legacy-map.json の順）
 * @param target 投入先
 */
export function planSeed(
  bodies: QuestionBody[],
  keys: QuestionKey[],
  sets: LegacySet[],
  target: SeedTarget,
): SeedPlan {
  const errors: string[] = [];
  const skipped: { id: string; reason: string }[] = [];
  const keyById = new Map(keys.map((k) => [k.id, k]));

  const questions: QuestionBody[] = [];
  const chosenKeys: QuestionKey[] = [];
  for (const body of bodies) {
    const reason = rejectReason(body, target);
    if (reason) {
      skipped.push({ id: body.id, reason });
      continue;
    }
    const key = keyById.get(body.id);
    if (!key) {
      errors.push(`${body.id}：正解・解説のファイルがありません`);
      continue;
    }
    questions.push(body);
    chosenKeys.push(key);
  }

  const included = new Set(questions.map((q) => q.id));
  const counters = new Map<LegacySetGroup, number>(); // まとまりごとの「第○回」の番号
  const examSets: ExamSetSeed[] = [];
  for (const set of sets) {
    const missing = set.questionIds.filter((id) => !included.has(id));
    if (missing.length > 0) {
      errors.push(`セット ${set.id}：投入しない問題が含まれています（${missing.join("、")}）`);
      continue;
    }
    const number = (counters.get(set.group) ?? 0) + 1;
    counters.set(set.group, number);
    examSets.push({
      id: set.id,
      mode: legacyModeOf(set.group),
      number,
      title: set.title,
      minutes: set.minutes,
      questionIds: set.questionIds,
      isFree: isFreeLegacySet(set.id),
    });
  }

  return { questions, keys: chosenKeys, examSets, skipped, errors };
}
