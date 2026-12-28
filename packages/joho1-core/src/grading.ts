/*
  ================================================================
  共通テスト「情報Ⅰ」の採点（docs/spec/12-joho1.md 6-1）
  ================================================================
  採点はサーバー（ゲストはサーバーアクション apps/joho1/src/app/actions.ts）だけで行います。
  この関数は画面にも DB にも触れない「純粋な関数」なので、単体テスト（grading.test.ts）で細かく確かめています。

  ■ 採点の単位（key の items）
    本番のマークシートは空欄（ア・イ…）ごとにマークしますが、点は「採点の単位」ごとに付きます。
      1つの空欄                … 合えば points 点
      数値（「ウエ」など）      … 全部の桁が合ってはじめて points 点（完答。scoring: "all"）
      完答（「カ・キ」）        … 全部が合ってはじめて points 点（scoring: "all"）
      順不同（「ク・ケ」）      … 順番を問わずに比べる（order: "any"）
      部分点（「各2点」）       … 合った空欄の数 × (points ÷ 空欄の数) 点（scoring: "each"）
    順不同と部分点は組み合わせられます（本番の「順不同・各2点」の形）。
    別解（alt）があれば、answer と alt のうち、いちばん点の高いものを使います。

  ■ 届いた解答は信用しない（parseAnswers）
    サーバーアクションは、だれでも好きな値で呼べる「公開の入口」です。
    届いた解答は、回にある問題・その問題にある空欄・その空欄で選べる値だけを残し、ほかは捨ててから採点します。
*/

import type { LessonMovie } from "../../../apps/fe/shared/lesson-movie";

import type { ExplBlock } from "./explanation";
import type { AnswerMap, BlankAnswers, BlankSpec, DaimonSlot, KeyItem, QuestionKey, Source } from "./types";
import type { AreaId } from "./topics";

/** 採点の単位1つの結果 */
export type GradedItem = {
  blanks: string[];
  answer: string[]; //               正解（answer の並び）
  selected: (string | null)[]; //    マークした値（マークしていない空欄は null）
  points: number;
  earned: number;
  correct: boolean; //               満点をとれたか
  order: "fixed" | "any";
  scoring: "all" | "each";
};

/** 1問（大問・小問）の結果 */
export type GradedQuestion = {
  id: string;
  points: number;
  earned: number;
  items: GradedItem[];
  expl: ExplBlock[];
  blankNotes: Record<string, string>;
  sources: Source[];
  /** 動画解説（ある問題だけ。採点したあとに、サーバーが apps/api/src/lib/lesson-movies.ts で足す） */
  movie?: LessonMovie;
};

/** 区切り（模擬試験の第1問・第2問A…）ごとの得点 */
export type SectionScore = { slot: DaimonSlot | "topic"; title: string; points: number; earned: number };
/** 分野ごとの得点 */
export type AreaScore = { area: AreaId; points: number; earned: number };

/** 回全体の結果 */
export type GradedSet = {
  points: number; //  満点
  earned: number; //  得点
  sections: SectionScore[];
  byArea: AreaScore[];
  questions: GradedQuestion[];
};

/** 採点に使う問題（body の一部と key） */
export type GradableQuestion = {
  id: string;
  area: AreaId;
  points: number;
  blanks: BlankSpec[];
  groupSizes: Record<string, number>; // 解答群の id → 選択肢の数（届いた解答の値の範囲を確かめるため）
  key: QuestionKey;
};

/**
 * 2つの並びのうち、同じ位置で同じ値の数を数える（順番どおりに比べる）。
 *
 * @param answer 正解の並び
 * @param selected マークした値の並び
 */
function countFixed(answer: string[], selected: (string | null)[]): number {
  return answer.filter((a, i) => selected[i] === a).length;
}

/**
 * 順番を問わずに、合っている数を数える（正解の並びから、マークした値を1つずつ消していく）。
 * 同じ値を2つの空欄にマークしても、正解に1つしかなければ1つ分しか数えない。
 *
 * @param answer 正解の並び
 * @param selected マークした値の並び
 */
function countAny(answer: string[], selected: (string | null)[]): number {
  const rest = [...answer];
  let hit = 0;
  for (const s of selected) {
    if (s === null) continue;
    const at = rest.indexOf(s);
    if (at !== -1) {
      rest.splice(at, 1);
      hit++;
    }
  }
  return hit;
}

/**
 * 採点の単位1つを採点する。
 *
 * @param item 採点の単位（key の items の1つ）
 * @param answers その問題の空欄への解答
 * @returns 結果（得点・満点か・マークした値）
 */
export function gradeItem(item: KeyItem, answers: BlankAnswers): GradedItem {
  const order = item.order ?? "fixed";
  const scoring = item.scoring ?? "all";
  const selected = item.blanks.map((b) => (Object.hasOwn(answers, b) ? answers[b] : null));
  const n = item.blanks.length;
  // 正解の候補（answer と別解）のうち、いちばん多く合うもので数える
  const hit = Math.max(
    ...[item.answer, ...(item.alt ?? [])].map((ans) => (order === "any" ? countAny(ans, selected) : countFixed(ans, selected))),
  );
  const earned = scoring === "each" ? (item.points * hit) / n : hit === n ? item.points : 0;
  return { blanks: item.blanks, answer: item.answer, selected, points: item.points, earned, correct: hit === n, order, scoring };
}

/**
 * 1問（大問・小問）を採点する。
 *
 * @param q 採点に使う問題
 * @param answers その問題の空欄への解答（parseAnswers で確かめたもの）
 * @returns 1問の結果（解説も、ここで初めて入る）
 */
export function gradeQuestion(q: GradableQuestion, answers: BlankAnswers): GradedQuestion {
  const items = q.key.items.map((item) => gradeItem(item, answers));
  return {
    id: q.id,
    points: q.points,
    earned: items.reduce((s, i) => s + i.earned, 0),
    items,
    expl: q.key.expl,
    blankNotes: q.key.blankNotes ?? {},
    sources: q.key.sources,
  };
}

/**
 * 1つの空欄に届いた値が、その空欄で選べる値かどうか。
 *
 * @param blank 空欄
 * @param value 届いた値
 * @param groupSizes 解答群の id → 選択肢の数
 */
export function isValidValue(blank: BlankSpec, value: unknown, groupSizes: Record<string, number>): value is string {
  if (typeof value !== "string" || !/^\d{1,2}$/.test(value)) return false;
  const n = Number(value);
  if (blank.type === "digit") return n >= 0 && n <= 9 && value.length === 1;
  const size = groupSizes[blank.group] ?? 0;
  // "01" のような書き方は認めない（同じ選択肢を2通りに書けると、比べ合わせを間違えるため）
  return n >= 0 && n < size && String(n) === value;
}

/**
 * 画面から届いた解答を確かめて、採点に使える形にする（回にない問題・空欄・選べない値は捨てる）。
 *
 * @param raw 届いた値（形は分からない前提）
 * @param questions 回の問題
 * @returns 確かめた解答
 */
export function parseAnswers(raw: unknown, questions: GradableQuestion[]): AnswerMap {
  const out: AnswerMap = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  const rec = raw as Record<string, unknown>;
  for (const q of questions) {
    const got = Object.hasOwn(rec, q.id) ? rec[q.id] : undefined;
    if (typeof got !== "object" || got === null || Array.isArray(got)) continue;
    const blanks: BlankAnswers = {};
    for (const b of q.blanks) {
      const v = Object.hasOwn(got, b.id) ? (got as Record<string, unknown>)[b.id] : undefined;
      if (isValidValue(b, v, q.groupSizes)) blanks[b.id] = v;
    }
    out[q.id] = blanks;
  }
  return out;
}

/**
 * 回全体を採点する。
 *
 * @param sections 回の区切り（第1問・第2問A…。論点の練習は区切り1つ）と、その中の問題の ID
 * @param questions 回の問題（区切りの中の ID がすべて入っていること）
 * @param answers 確かめた解答（parseAnswers の結果）
 * @returns 回全体の結果（区切りごと・分野ごとの得点と、問題ごとの結果）
 */
export function gradeSet(
  sections: { slot: DaimonSlot | "topic"; title: string; questionIds: string[] }[],
  questions: GradableQuestion[],
  answers: AnswerMap,
): GradedSet {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const graded = new Map<string, GradedQuestion>();
  for (const q of questions) graded.set(q.id, gradeQuestion(q, answers[q.id] ?? {}));

  const sum = (ids: string[], f: (g: GradedQuestion) => number) => ids.reduce((s, id) => s + f(graded.get(id)!), 0);
  const sectionScores = sections.map((s) => ({
    slot: s.slot,
    title: s.title,
    points: sum(s.questionIds, (g) => g.points),
    earned: sum(s.questionIds, (g) => g.earned),
  }));

  // 分野ごと：その問題の分野（body の area）に、問題の得点をまとめる
  const areaMap = new Map<AreaId, AreaScore>();
  for (const q of questions) {
    const g = graded.get(q.id)!;
    const cur = areaMap.get(q.area) ?? { area: q.area, points: 0, earned: 0 };
    areaMap.set(q.area, { area: q.area, points: cur.points + g.points, earned: cur.earned + g.earned });
  }

  const order = sections.flatMap((s) => s.questionIds).filter((id) => byId.has(id));
  return {
    points: sectionScores.reduce((s, x) => s + x.points, 0),
    earned: sectionScores.reduce((s, x) => s + x.earned, 0),
    sections: sectionScores,
    byArea: [...areaMap.values()].sort((a, b) => a.area - b.area),
    questions: order.map((id) => graded.get(id)!),
  };
}

