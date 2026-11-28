"use server";
/*
  ================================================================
  サーバーアクション：問題を選ぶ・採点する
  ================================================================
  "use server" ＝ このファイルの関数を「サーバーで動く関数（サーバーアクション）」にする印です。
  ブラウザの部品からふつうの関数のように呼べますが、実際の処理はサーバーで動き、結果だけがブラウザに届きます。

  ■ なぜサーバーで選んで、サーバーで採点するのか（セキュリティ）
    正解と解説（key）はサーバーだけが読みます（CLAUDE.md の「絶対に守るルール」1）。
    ・startExam … 選んだ問題の「問題文だけ」を返す。正解・解説は返さない
    ・submitExam … 届いた解答を key と照らして採点し、そのあとで初めて正解・解説を返す
    サーバーアクションは、だれでも好きな値で呼べる「公開の入口」です。届いた値（ID・分野・解答）は信用せず、
    形と中身を必ず確かめます（Next.js のドキュメント use-server の Security considerations）。

  今はゲスト（ログインしない人）だけの最小版です。結果は保存しません（ログインと記録は MX-7 の後半）。
*/

import { parseDomain } from "@/lib/domains";
import { domainCounts, MOCK_MINUTES, MOCK_TOTAL, overlapMap, pickQuestions, PRACTICE_COUNT } from "@/lib/exam-plan";
import { isCorrect, sanitizeSelection, summarize } from "@/lib/grading";
import { loadKey, loadOverlaps, loadUsableBodies } from "@/lib/questions.server";
import type { DomainId, Label, PublicQuestion } from "@/lib/types";

/** 始めた試験（画面に返すもの） */
export type StartedExam =
  | { ok: true; mode: "mock" | "practice"; minutes: number | null; questions: PublicQuestion[] }
  | { ok: false; message: string };

/**
 * 模擬試験か分野別の練習の問題を選ぶ。
 *
 * @param input mode が "mock" なら65問・90分。"practice" なら domain（1〜5）から10問・時間なし
 * @returns 問題文の並び（正解・解説は入れない）。問題が足りなければ ok: false
 */
export async function startExam(input: { mode: "mock" } | { mode: "practice"; domain: number }): Promise<StartedExam> {
  const bodies = loadUsableBodies();
  let counts: Partial<Record<DomainId, number>>;
  if (input?.mode === "mock") {
    counts = domainCounts(MOCK_TOTAL);
  } else if (input?.mode === "practice") {
    const domain = parseDomain(input.domain);
    if (!domain) return { ok: false, message: "分野の指定が正しくありません。" };
    counts = { [domain]: PRACTICE_COUNT };
  } else {
    return { ok: false, message: "モードの指定が正しくありません。" };
  }

  // Math.random はサーバーで動く（だれが何を引いたかで、解答の結果が変わることはない）
  // よく似た問題は、同じ回に一緒に入れない（exam-plan.ts の pickQuestions の説明）
  const ids = pickQuestions(bodies, counts, Math.random, overlapMap(loadOverlaps(bodies)));
  if (!ids) return { ok: false, message: "この出題に使える問題が、まだ足りません（準備中）。" };

  const byId = new Map(bodies.map((b) => [b.id, b]));
  const questions = ids.map((id) => {
    const b = byId.get(id)!;
    // 画面に送るのは、表示に要る項目だけ（状態・難易度・正解は送らない）
    return { id: b.id, domain: b.domain, topic: b.topic, question: b.question, choices: b.choices, answerCount: b.answerCount };
  });
  return { ok: true, mode: input.mode, minutes: input.mode === "mock" ? MOCK_MINUTES : null, questions };
}

/** 1問分の採点の結果（提出のあとにだけ返す） */
export type GradedQuestion = {
  id: string;
  correct: boolean;
  selected: Label[];
  answer: Label[];
  explanation: string;
  choiceNotes: [Label, string][];
};

/** 採点の結果 */
export type GradedExam =
  | { ok: true; correct: number; total: number; rate: number; byDomain: ReturnType<typeof summarize>["byDomain"]; items: GradedQuestion[] }
  | { ok: false; message: string };

/**
 * 解答を採点する。
 *
 * @param ids 出題された問題の ID の並び（画面が持っていたもの。信用せずに確かめる）
 * @param answers 問題の ID → 選んだ記号の並び
 * @returns 正答率・分野別の成績・問題ごとの正誤と解説
 */
export async function submitExam(ids: unknown, answers: unknown): Promise<GradedExam> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MOCK_TOTAL) {
    return { ok: false, message: "解答の形が正しくありません。" };
  }
  const usable = new Map(loadUsableBodies().map((b) => [b.id, b]));
  const unique = [...new Set(ids)];
  // 出してよい問題だけを採点する（存在しない ID・下書きの ID を送られても、key を読まない）
  if (unique.length !== ids.length || !unique.every((id) => typeof id === "string" && usable.has(id))) {
    return { ok: false, message: "解答の形が正しくありません。" };
  }
  const answerMap = (answers && typeof answers === "object" ? answers : {}) as Record<string, unknown>;

  const items: GradedQuestion[] = (unique as string[]).map((id) => {
    const body = usable.get(id)!;
    const key = loadKey(id);
    const selected = sanitizeSelection(answerMap[id], body.choices.length);
    return {
      id,
      correct: isCorrect(selected, key.answer),
      selected,
      answer: key.answer,
      explanation: key.explanation,
      choiceNotes: key.choiceNotes ?? [],
    };
  });
  const summary = summarize(items.map((it) => ({ domain: usable.get(it.id)!.domain, correct: it.correct })));
  return { ok: true, ...summary, items };
}
