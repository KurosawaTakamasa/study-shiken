/*
  ================================================================
  採点（AWS AI プラクティショナー）
  ================================================================
  ・単一選択：選んだ1つが正解なら正解。
  ・複数選択：選んだ組が正解の組と「ちょうど同じ」ときだけ正解（本番と同じく部分点なし）。
  ・得点は正答率（%）。本番の 100〜1,000 のスケールスコアは計算方法が公開されていないので、換算はしない
    （docs/spec/10-multi-exam.md 3-1）。

  採点はサーバーで行います（ゲストは apps/aif のサーバーアクション、ログイン中は Lambda submitAifAttempt）。
  どちらも、この同じ関数を使うので、ゲストとログイン中で採点の決まりが食い違いません。
  この関数そのものは純粋な関数（同じ入力なら必ず同じ結果を返し、DB や画面に触れない関数）なので、単体テストで確かめます。
*/

import type { LessonMovie } from "../../../apps/fe/shared/lesson-movie";

import { DOMAINS } from "./domains";
import { explBlocksOf, type ExplBlock } from "./explanation";
import { LABELS, type DomainId, type Label } from "./types";

/**
 * 選んだ記号の並びが、正解の組とちょうど同じか（順番は問わない）。
 *
 * @param selected 選んだ記号
 * @param answer 正解の記号
 * @returns 正解なら true
 */
export function isCorrect(selected: readonly Label[], answer: readonly Label[]): boolean {
  const s = new Set(selected);
  if (s.size !== selected.length) return false; // 同じ記号を2回送ってきたものは不正な解答として不正解
  return s.size === answer.length && answer.every((a) => s.has(a));
}

/**
 * 画面から届いた解答を確かめる（記号以外・重なり・数の多すぎを落とす）。
 * 画面から届く値は、開発者ツールで自由に書き換えられるので、信用せずにここで形を確かめる。
 *
 * @param value 届いた値
 * @param choiceCount その問題の選択肢の数
 * @returns 正しい形の記号の並び。形が違えば空の並び（＝未解答として不正解）
 */
export function sanitizeSelection(value: unknown, choiceCount: number): Label[] {
  if (!Array.isArray(value)) return [];
  const allowed = LABELS.slice(0, choiceCount) as readonly string[];
  const picked = value.filter((v): v is Label => typeof v === "string" && allowed.includes(v));
  return new Set(picked).size === picked.length ? picked : [];
}

/** 分野1つ分の成績 */
export type DomainScore = { domain: DomainId; correct: number; total: number; rate: number };

/**
 * 正誤の一覧から、全体と分野別の正答率を出す。
 *
 * @param results 問題ごとの分野と正誤
 * @returns 正解数・問題数・正答率（0〜100 の整数）・分野別の成績（問題のある分野だけ、番号の順）
 */
export function summarize(results: readonly { domain: DomainId; correct: boolean }[]) {
  const correct = results.filter((r) => r.correct).length;
  const total = results.length;
  const byDomain: DomainScore[] = DOMAINS.flatMap((d) => {
    const inD = results.filter((r) => r.domain === d.id);
    if (inD.length === 0) return [];
    const c = inD.filter((r) => r.correct).length;
    return [{ domain: d.id, correct: c, total: inD.length, rate: Math.round((c / inD.length) * 100) }];
  });
  return { correct, total, rate: total === 0 ? 0 : Math.round((correct / total) * 100), byDomain };
}

/** 解答の並び（問題の ID → 選んだ記号の並び） */
export type AnswerMap = Record<string, Label[]>;

/**
 * 画面から届いた「解答のまとまり」を確かめて、出題した問題の分だけの、正しい形の解答にする。
 * 出題していない問題の ID や、形の違う値は捨てる（届いた値は信用しない。sanitizeSelection と同じ理由）。
 *
 * @param value 届いた値（{ "aif-0001": ["A"], … } の形のはず）
 * @param questions 出題した問題の ID と、選択肢の数
 * @returns 出題した問題の分だけの解答（選んでいない問題は入れない）
 */
export function parseAnswerMap(value: unknown, questions: readonly { id: string; choiceCount: number }[]): AnswerMap {
  /*
    API（AppSync）の JSON の引数は、JSON の文字列のまま Lambda に届くことがあるので、文字列なら読み直す
    （基本情報の shared/answers.ts の fromJson と同じ考え方）。読めない文字列は「解答なし」とする
  */
  let v = value;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      v = {};
    }
  }
  const raw = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const out: AnswerMap = {};
  for (const q of questions) {
    // hasOwn ＝ そのオブジェクト自身が持つ項目か（"__proto__" など、もとから見える項目を読まないため）
    if (!Object.hasOwn(raw, q.id)) continue;
    const picked = sanitizeSelection(raw[q.id], q.choiceCount);
    if (picked.length > 0) out[q.id] = picked;
  }
  return out;
}

/**
 * 選んだ記号の並びを、記録（AnswerHistory の chosen）に入れる文字列にする。
 * 並び順をそろえる（A,C と C,A を同じ記録にする）。選んでいなければ null。
 *
 * @param selected 選んだ記号
 * @returns "A" や "A,C" の形。選んでいなければ null
 */
export function chosenText(selected: readonly Label[]): string | null {
  if (selected.length === 0) return null;
  return [...selected].sort().join(",");
}

/** 1問分の採点の結果（提出のあとにだけ返す） */
export type GradedItem = {
  id: string;
  correct: boolean;
  selected: Label[];
  answer: Label[];
  explanation: string;
  /** 画面に出す解説の部品（expl がない問題は、explanation を1つの段落にしたもの。explBlocksOf） */
  expl: ExplBlock[];
  choiceNotes: [Label, string][];
  /** 動画解説（ある問題だけ。採点したあとに、サーバーが apps/api/src/lib/lesson-movies.ts で足す） */
  movie?: LessonMovie;
};

/** 1回分の採点の結果 */
export type GradedSet = ReturnType<typeof summarize> & { items: GradedItem[] };

/**
 * 1回分を採点する（ゲストのサーバーアクションと、ログイン中の Lambda submitAifAttempt の両方が使う）。
 *
 * @param questions 出題した問題（出す順）。正解・解説を含む
 * @param answers 解答（parseAnswerMap で形を確かめたもの）
 * @returns 全体・分野別の正答率と、問題ごとの正誤・正解・解説
 */
export function gradeSet(
  questions: readonly {
    id: string;
    domain: DomainId;
    answer: Label[];
    explanation: string;
    expl?: ExplBlock[];
    choiceNotes?: [Label, string][];
  }[],
  answers: AnswerMap,
): GradedSet {
  const items: GradedItem[] = questions.map((q) => {
    const selected = answers[q.id] ?? [];
    return {
      id: q.id,
      correct: isCorrect(selected, q.answer),
      selected,
      answer: q.answer,
      explanation: q.explanation,
      expl: explBlocksOf(q),
      // 読みやすい形の解説（expl）がある問題は、選択肢ごとの解説を expl の中（表など）に取り込んでいるので、
      // 別の箇条書きとしては返さない（同じことが2回出ないようにするため）
      choiceNotes: q.expl && q.expl.length > 0 ? [] : (q.choiceNotes ?? []),
    };
  });
  const summary = summarize(questions.map((q, i) => ({ domain: q.domain, correct: items[i].correct })));
  return { ...summary, items };
}
