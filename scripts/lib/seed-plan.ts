/*
  ================================================================
  DB に投入する問題・正解・セットを選ぶ（scripts/seed.ts の中身の判断部分）
  ================================================================
  実際の書き込み（DynamoDB への通信）とは切り離した純粋な関数にして、
  seed-plan.test.ts で「本番に入れてはいけない問題が入らないこと」を単体テストしています。

  ■ 投入してよい問題（CLAUDE.md の「絶対に守るルール」6）
    本番（production）… status が reviewed か published、かつ分類が「未分類」でない問題だけ
                         （未分類の扱いは shared/types/question.ts の UNCLASSIFIED の説明）
    sandbox・dev（開発・確認用） … discarded（廃棄）以外はすべて。画面の確認に、まだレビュー前の問題も使うため
                                   （dev に verified の問題を入れるのは、2026-11-08 開発者の決定）

  ■ セット
    本番では、セットの問題が1問でも投入できないなら、投入そのものを止めます（エラー）。
    そのセットだけ黙って飛ばすと、「あるはずのセットがない」ことに気づきにくいためです。
*/

import type { BuiltSet } from "../../shared/set-builder";
import { UNCLASSIFIED, type QuestionBody, type QuestionKey } from "../../shared/types/question";

/**
 * 投入先
 *   sandbox    … 開発者ごとの開発環境（npx ampx sandbox）
 *   dev        … Amplify Hosting の dev ブランチ（試しのデプロイ用。公開はしていない確認用の環境）
 *   production … Amplify Hosting の main ブランチ（本番）
 */
export type SeedTarget = "sandbox" | "dev" | "production";

/** 本番のブランチの名前 */
export const PRODUCTION_BRANCH = "main";

/**
 * 指定した投入先と、amplify_outputs.json のバックエンドが合っているかを確かめる。
 * 取り違え（例：dev に入れるつもりで、本番のファイルを指定した）を、書き込む前に止めるためです。
 *
 * @param target 指定した投入先（--target）
 * @param backendType amplify_outputs.json の custom.backendType（"sandbox" か "branch"）
 * @param branchName amplify_outputs.json の custom.branchName（ブランチの名前）
 * @returns 合っていれば null、合っていなければ理由
 */
export function targetMismatch(
  target: SeedTarget,
  backendType: string,
  branchName: string | undefined,
): string | null {
  if (target === "sandbox") {
    return backendType === "sandbox" ? null : `amplify_outputs.json は sandbox のものではありません（${backendType}）`;
  }
  if (backendType !== "branch") return `--target ${target} なのに、amplify_outputs.json が ${backendType} のものです`;
  if (!branchName) return "amplify_outputs.json にブランチの名前（branchName）がありません";
  if (target === "production" && branchName !== PRODUCTION_BRANCH) {
    return `--target production なのに、ブランチが ${branchName} です（本番は ${PRODUCTION_BRANCH}）`;
  }
  if (target === "dev" && branchName === PRODUCTION_BRANCH) {
    return `--target dev なのに、ブランチが本番（${PRODUCTION_BRANCH}）です`;
  }
  return null;
}

/**
 * DynamoDB の ExamSet に入れる項目。content/sets/sets.json のセット（BuiltSet）と同じ形。
 * 無料かどうか（isFree）も sets.json で決まっているので、画面と DB で食い違うことはありません。
 */
export type ExamSetSeed = BuiltSet;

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
 * @param sets セット（content/sets/sets.json の順）
 * @param target 投入先
 */
export function planSeed(
  bodies: QuestionBody[],
  keys: QuestionKey[],
  sets: BuiltSet[],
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
  const examSets: ExamSetSeed[] = [];
  for (const set of sets) {
    const missing = set.questionIds.filter((id) => !included.has(id));
    if (missing.length > 0) {
      errors.push(`セット ${set.id}：投入しない問題が含まれています（${missing.join("、")}）`);
      continue;
    }
    examSets.push(set);
  }

  return { questions, keys: chosenKeys, examSets, skipped, errors };
}
