/*
  ================================================================
  採点（AWS 認定 CLF・SAA で共通）
  ================================================================
  ・択一選択：選んだ1つが正解なら正解。
  ・複数選択：選んだ組が正解の組と「ちょうど同じ」ときだけ正解（本番と同じく部分点なし）。
  ・得点は正答率（%）。本番の 100〜1,000 の換算スコアは計算方法が公開されていないので、換算しない。
    合格の目安は「このサイトの目安」として、試験の設定の passRate（CLF 70%・SAA 72%）と比べる
    （docs/spec/13-aws-clf-saa.md 2-2、開発者の決定 Q8）。

  採点はサーバーで行います（ゲストは画面のアプリのサーバーアクション、ログイン中は Lambda）。
  どちらもこの同じ関数を使うので、ゲストとログイン中で採点の決まりが食い違いません。
  この関数そのものは純粋な関数（同じ入力なら必ず同じ結果を返し、DB や画面に触れない関数）なので、単体テストで確かめます。
  決まりは AWS AI（packages/aif-core/src/grading.ts）と同じで、分野の一覧を試験の設定から受け取るところだけが違います。
*/

import type { LessonMovie } from "../../../apps/fe/shared/lesson-movie";

import type { DomainId, ExamSpec } from "./exam-spec";
import { explBlocksOf, type CertExplBlock } from "./explanation";
import { LABELS, type Label } from "./types";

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
 * 画面から届いた解答を確かめる（記号以外・重なり・選択肢の外の記号を落とす）。
 * 画面から届く値は、開発者ツールで自由に書き換えられるので、信用せずにここで形を確かめる。
 *
 * 使ってよい記号は試験ごとに違う（AWS は A〜E、SC は ア〜エ）ので、試験の設定の labels を受け取ります。
 * ほかの試験の記号（SC に "A" など）が届いたら、選択肢の外の記号として捨てます。
 *
 * @param value 届いた値
 * @param choiceCount その問題の選択肢の数
 * @param labels その試験の記号（試験の設定の labels。省略すると AWS の A〜E）
 * @returns 正しい形の記号の並び。形が違えば空の並び（＝未解答として不正解）
 */
export function sanitizeSelection(value: unknown, choiceCount: number, labels: readonly Label[] = LABELS): Label[] {
  if (!Array.isArray(value)) return [];
  if (value.length > choiceCount) return []; // 選択肢の数より長い並びは、それだけでおかしいので読まない
  const allowed = labels.slice(0, choiceCount) as readonly string[];
  const picked = value.filter((v): v is Label => typeof v === "string" && allowed.includes(v));
  return new Set(picked).size === picked.length ? picked : [];
}

/** 分野1つ分の成績 */
export type DomainScore = { domain: DomainId; correct: number; total: number; rate: number };

/**
 * 正解数と問題数から、正答率（0〜100 の整数）を出す。問題が0なら 0。
 *
 * @param correct 正解の数
 * @param total 問題の数
 */
export function rateOf(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

/**
 * 正誤の一覧から、全体と分野別の正答率を出す。
 *
 * @param spec 試験の設定（分野の一覧に使う）
 * @param results 問題ごとの分野と正誤
 * @returns 正解数・問題数・正答率・合格の目安に届いたか・分野別の成績（問題のある分野だけ、番号の順）
 */
export function summarize(spec: ExamSpec, results: readonly { domain: DomainId; correct: boolean }[]) {
  const correct = results.filter((r) => r.correct).length;
  const total = results.length;
  const byDomain: DomainScore[] = spec.domains.flatMap((d) => {
    const inD = results.filter((r) => r.domain === d.id);
    if (inD.length === 0) return [];
    const c = inD.filter((r) => r.correct).length;
    return [{ domain: d.id, correct: c, total: inD.length, rate: rateOf(c, inD.length) }];
  });
  const rate = rateOf(correct, total);
  return { correct, total, rate, passed: isPassing(spec, rate), byDomain };
}

/**
 * 正答率が、このサイトの合格の目安（CLF 70%・SAA 72%）に届いているか。
 * 本番の合否ではないので、画面では必ず「このサイトの目安」（exam-spec.ts の PASS_RATE_NOTE）と一緒に出す。
 *
 * @param spec 試験の設定
 * @param rate 正答率（0〜100）
 * @returns 届いていれば true
 */
export function isPassing(spec: ExamSpec, rate: number): boolean {
  return rate >= spec.passRate;
}

/** 解答の並び（問題の ID → 選んだ記号の並び） */
export type AnswerMap = Record<string, Label[]>;

/**
 * 画面から届いた「解答のまとまり」を確かめて、出題した問題の分だけの、正しい形の解答にする。
 * 出題していない問題の ID や、形の違う値は捨てる（届いた値は信用しない。sanitizeSelection と同じ理由）。
 *
 * @param value 届いた値（{ "clf-0001": ["A"], … } の形のはず。SC は { "sc-a2-0001": ["ウ"] }）
 * @param questions 出題した問題の ID と、選択肢の数
 * @param labels その試験の記号（試験の設定の labels。省略すると AWS の A〜E。SC では必ず渡す）
 * @returns 出題した問題の分だけの解答（選んでいない問題は入れない）
 */
export function parseAnswerMap(
  value: unknown,
  questions: readonly { id: string; choiceCount: number }[],
  labels: readonly Label[] = LABELS,
): AnswerMap {
  /*
    API（AppSync）の JSON の引数は、JSON の文字列のまま Lambda に届くことがあるので、文字列なら読み直す。
    読めない文字列は「解答なし」とする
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
    const picked = sanitizeSelection(raw[q.id], q.choiceCount, labels);
    if (picked.length > 0) out[q.id] = picked;
  }
  return out;
}

/**
 * 選んだ記号の並びを、記録（解答の履歴の chosen）に入れる文字列にする。
 * 並び順をそろえる（A,C と C,A を同じ記録にする）。選んでいなければ null。
 * ア〜エ も文字の順（ア→イ→ウ→エ）に並ぶので、同じ関数で SC の答えも保存できます。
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
  /** 画面に出す解説の部品（expl がない問題は、explanation を1つの段落にしたもの） */
  expl: CertExplBlock[];
  choiceNotes: [Label, string][];
  /** 動画解説（ある問題だけ。採点したあとに、サーバーが apps/api/src/lib/lesson-movies.ts で足す） */
  movie?: LessonMovie;
};

/** 1回分の採点の結果 */
export type GradedSet = ReturnType<typeof summarize> & { items: GradedItem[] };

/**
 * 1回分を採点する（ゲストのサーバーアクションと、ログイン中の Lambda の両方が使う）。
 *
 * @param spec 試験の設定
 * @param questions 出題した問題（出す順）。正解・解説を含む
 * @param answers 解答（parseAnswerMap で形を確かめたもの）
 * @returns 全体・分野別の正答率、合格の目安に届いたか、問題ごとの正誤・正解・解説
 */
export function gradeSet(
  spec: ExamSpec,
  questions: readonly {
    id: string;
    domain: DomainId;
    answer: Label[];
    explanation: string;
    expl?: CertExplBlock[];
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
      // 読みやすい形の解説（expl）がある問題は、選択肢ごとの解説を expl の中に取り込んでいるので、
      // 別の箇条書きとしては返さない（同じことが2回出ないようにするため。AWS AI と同じ）
      choiceNotes: q.expl && q.expl.length > 0 ? [] : (q.choiceNotes ?? []),
    };
  });
  const summary = summarize(
    spec,
    questions.map((q, i) => ({ domain: q.domain, correct: items[i].correct })),
  );
  return { ...summary, items };
}
