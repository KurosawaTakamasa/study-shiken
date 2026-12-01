/*
  単体テスト用の「テストの問題」を作る道具（テストからだけ使う。本番のコードからは読み込まない）。
  まだ本物の問題が少ない（見本しかない）うちでも、回の組み方を 300問の規模で確かめられるようにするためです。
  計画書の配分（docs/spec/13-aws-clf-saa.md 5-2・5-3）と同じ数の問題を作れます。
*/

import type { DomainId, ExamSpec, Level } from "./exam-spec";
import type { QuestionBody, QuestionKey, QuestionStatus } from "./types";

/** 計画書 5-2 の、300問の分野ごとの数 */
export const PLAN_300: Record<"clf" | "saa", Record<DomainId, number>> = {
  clf: { 1: 72, 2: 90, 3: 102, 4: 36 },
  saa: { 1: 90, 2: 78, 3: 72, 4: 60 },
};

/**
 * テストの問題1問（body と key）を作る。
 *
 * @param spec 試験の設定
 * @param n 通し番号（ID の数字）
 * @param domain 分野
 * @param level 難易度
 * @param status 状態（既定は reviewed）
 */
export function makeQuestion(
  spec: ExamSpec,
  n: number,
  domain: DomainId,
  level: Level,
  status: QuestionStatus = "reviewed",
): { body: QuestionBody; key: QuestionKey } {
  const id = `${spec.idPrefix}-${String(n).padStart(4, "0")}`;
  return {
    body: {
      id,
      exam: spec.id,
      domain,
      topic: `テーマ${n}`,
      level,
      status,
      question: `テストの問題 ${n}`,
      choices: ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      answerCount: 1,
    },
    key: { id, answer: ["A"], explanation: `解説 ${n}` },
  };
}

/**
 * 分野ごとの数どおりに、テストの問題をまとめて作る。各分野の中の難易度は、試験の設定の割合（levelMix）に合わせる。
 *
 * @param spec 試験の設定
 * @param perDomain 分野の番号 → 問題数
 * @returns body と key の並び（ID の順）
 */
export function makeQuestions(spec: ExamSpec, perDomain: Record<DomainId, number>) {
  const bodies: QuestionBody[] = [];
  const keys: QuestionKey[] = [];
  let n = 0;
  for (const [d, count] of Object.entries(perDomain)) {
    const basic = Math.round((count * spec.levelMix.basic) / 100);
    for (let i = 0; i < count; i++) {
      n += 1;
      const q = makeQuestion(spec, n, Number(d), i < basic ? "basic" : "advanced");
      bodies.push(q.body);
      keys.push(q.key);
    }
  }
  return { bodies, keys };
}
