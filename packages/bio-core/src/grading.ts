/*
  ================================================================
  採点（共通テストの形：解答番号ごと・完答・順不同・部分点）
  ================================================================
  採点はサーバーで行います（apps/bio のサーバーアクション submitExam）。
  ここにあるのは純粋な関数（同じ入力なら必ず同じ結果を返し、ファイル・画面・DB に触れない関数）なので、単体テストで確かめます。
  ログインと記録の保存を足したとき（BIO-6）は、Lambda もこの同じ関数で採点します（ゲストとログイン中で採点の決まりが食い違わないように）。

  ■ 採点のしかた（PartKey の scoring）
    each      … 解答番号ごとに、正解なら points 点。決まった誤答に部分点（partial）を付けられる
    all       … 完答。すべての解答番号が正しいときだけ points 点
    unordered … 順不同。選んだ番号のうち、正解の集まりに入っているもの1つにつき points 点（同じ番号を2回選んでも1つと数える）

  ■ 点数の出し方
    共通テストの得点（50点満点など）と、正答率（%）を出します。「本番の何点に当たるか」の換算はしません
    （平均点が年によって大きく動くため。11-biology.md 2-2）。
*/

import type { LessonMovie } from "../../../apps/fe/shared/lesson-movie";

import type { Block } from "./blocks";
import { FIELDS, SKILL_ORDER, type FieldId, type Skill } from "./fields";
import { markKey, type AnswerMap, type PartKey, type PublicQuestion, type Scoring } from "./types";

/** 選んでいない解答番号は null */
export type Picked = number | null;

/** 小問1つ分の採点の結果 */
export type GradedPart = {
  no: number;
  /** 取った点 */
  earned: number;
  /** 満点 */
  max: number;
  /** 解答番号ごとの、選んだ選択肢（選んでいなければ null） */
  picked: Picked[];
  /** 解答番号ごとの正解 */
  answer: number[];
  /** 解答番号ごとの正誤（順不同は「正解の集まりに入っているか」） */
  markCorrect: boolean[];
  scoring: Scoring;
  /** 満点を取ったか */
  correct: boolean;
  expl: Block[];
  choiceNotes: { choice: number; note: string }[];
};

/**
 * 小問の満点を出す。
 *
 * @param key 小問の正解・配点
 * @returns 満点
 */
export function partMaxPoints(key: Pick<PartKey, "scoring" | "points" | "answer">): number {
  return key.scoring === "all" ? key.points : key.points * key.answer.length;
}

/**
 * 小問1つを採点する。
 *
 * @param key 小問の正解・配点・解説
 * @param picked 解答番号ごとの、選んだ選択肢（並びの数は解答番号の数。足りない分は未解答として扱う）
 * @returns 取った点・満点・解答番号ごとの正誤
 */
export function gradePart(key: PartKey, picked: readonly Picked[]): GradedPart {
  const n = key.answer.length;
  const p: Picked[] = Array.from({ length: n }, (_, i) => picked[i] ?? null);
  let earned = 0;
  let markCorrect: boolean[];

  if (key.scoring === "unordered") {
    // 正解の集まりのうち、まだ使っていないものに当たったら1つ分の点。同じ番号を2回選んでも、2回目は当たりにしない
    const remaining = new Set(key.answer);
    markCorrect = p.map((c) => {
      if (c !== null && remaining.has(c)) {
        remaining.delete(c);
        return true;
      }
      return false;
    });
    earned = markCorrect.filter(Boolean).length * key.points;
  } else {
    markCorrect = p.map((c, i) => c !== null && c === key.answer[i]);
    if (key.scoring === "all") {
      earned = markCorrect.every(Boolean) ? key.points : 0;
    } else {
      earned = markCorrect.reduce((sum, ok, i) => {
        if (ok) return sum + key.points;
        // 部分点：決まった誤答を選んだときだけ（mark は1から数える）
        const hit = key.partial?.find((x) => x.mark === i + 1 && x.choice === p[i]);
        return sum + (hit ? hit.points : 0);
      }, 0);
    }
  }
  const max = partMaxPoints(key);
  return {
    no: key.no,
    earned,
    max,
    picked: p,
    answer: [...key.answer],
    markCorrect,
    scoring: key.scoring,
    correct: earned === max,
    expl: key.expl,
    choiceNotes: key.choiceNotes ?? [],
  };
}

/**
 * 画面から届いた解答を確かめて、出題した解答番号の分だけの、正しい形の解答にする。
 * 画面から届く値は、開発者ツールで自由に書き換えられるので信用しません。
 * 出題していない解答番号・選択肢の数を超える番号・整数でない値は捨てます（＝未解答として採点）。
 *
 * @param value 届いた値（{ "bio-0001:1:1": 2, … } の形のはず）
 * @param questions 出題した問題（小問ごとの解答番号の数と選択肢の数を読む）
 * @returns 正しい形の解答（選んでいない解答番号は入れない）
 */
export function parseAnswers(value: unknown, questions: readonly Pick<PublicQuestion, "id" | "parts">[]): AnswerMap {
  const raw = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out: AnswerMap = {};
  for (const q of questions) {
    for (const part of q.parts) {
      const count = choiceCount(part.choices);
      for (let m = 1; m <= part.marks; m++) {
        const k = markKey(q.id, part.no, m);
        // hasOwn ＝ そのオブジェクト自身が持つ項目か（"__proto__" など、もとから見える項目を読まないため）
        if (!Object.hasOwn(raw, k)) continue;
        const v = raw[k];
        if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < count) out[k] = v;
      }
    }
  }
  return out;
}

/**
 * 解答群の選択肢の数。
 *
 * @param choices 解答群
 */
export function choiceCount(choices: PublicQuestion["parts"][number]["choices"]): number {
  return choices.t === "list" ? choices.items.length : choices.rows.length;
}

/** 1問分の採点の結果 */
export type GradedQuestion = {
  id: string;
  field: FieldId;
  earned: number;
  max: number;
  parts: GradedPart[];
  /** 動画解説（ある問題だけ。採点したあとに、サーバーが apps/api/src/lib/lesson-movies.ts で足す） */
  movie?: LessonMovie;
};

/** 分野・問う力ごとの点 */
export type ScoreRow<K> = { key: K; earned: number; max: number; rate: number };

/** 1回分の採点の結果 */
export type GradedSet = {
  earned: number;
  max: number;
  /** 正答率（取った点 ÷ 満点。0〜100 の整数） */
  rate: number;
  /** 正しく答えた解答番号の数・解答番号の数 */
  correctMarks: number;
  totalMarks: number;
  byField: ScoreRow<FieldId>[];
  bySkill: ScoreRow<Skill>[];
  items: GradedQuestion[];
};

/** 点数の割合（0〜100 の整数。満点が0なら0） */
const rateOf = (earned: number, max: number) => (max === 0 ? 0 : Math.round((earned / max) * 100));

/**
 * 1回分を採点する（ゲストのサーバーアクションが使う）。
 *
 * @param questions 出題した問題（出す順）。問題文（小問の番号・問う力）と正解（key の parts）
 * @param answers 解答（parseAnswers で形を確かめたもの）
 * @returns 得点・正答率・分野別・問う力別の点と、問題ごとの正誤・正解・解説
 */
export function gradeSet(
  questions: readonly {
    id: string;
    field: FieldId;
    parts: readonly { no: number; skill: Skill }[];
    keys: readonly PartKey[];
  }[],
  answers: AnswerMap,
): GradedSet {
  const fieldSum = new Map<FieldId, { earned: number; max: number }>();
  const skillSum = new Map<Skill, { earned: number; max: number }>();
  const add = <K>(map: Map<K, { earned: number; max: number }>, k: K, earned: number, max: number) => {
    const cur = map.get(k) ?? { earned: 0, max: 0 };
    map.set(k, { earned: cur.earned + earned, max: cur.max + max });
  };
  let correctMarks = 0;
  let totalMarks = 0;

  const items: GradedQuestion[] = questions.map((q) => {
    const parts = q.parts.map((part) => {
      const key = q.keys.find((k) => k.no === part.no);
      // 正解のない小問は、データの誤り（形の確認で止めているはず）。黙って0点にせず、すぐに気づけるようにエラーにする
      if (!key) throw new Error(`${q.id} の問${part.no} の正解がありません。`);
      const picked = key.answer.map((_, i) => answers[markKey(q.id, part.no, i + 1)] ?? null);
      const g = gradePart(key, picked);
      add(skillSum, part.skill, g.earned, g.max);
      correctMarks += g.markCorrect.filter(Boolean).length;
      totalMarks += g.markCorrect.length;
      return g;
    });
    const earned = parts.reduce((s, p) => s + p.earned, 0);
    const max = parts.reduce((s, p) => s + p.max, 0);
    add(fieldSum, q.field, earned, max);
    return { id: q.id, field: q.field, earned, max, parts };
  });

  const earned = items.reduce((s, i) => s + i.earned, 0);
  const max = items.reduce((s, i) => s + i.max, 0);
  return {
    earned,
    max,
    rate: rateOf(earned, max),
    correctMarks,
    totalMarks,
    // 分野・問う力は決まった順に並べる（出題のない分野は出さない）
    byField: FIELDS.flatMap((f) => {
      const s = fieldSum.get(f.id);
      return s ? [{ key: f.id, ...s, rate: rateOf(s.earned, s.max) }] : [];
    }),
    bySkill: SKILL_ORDER.flatMap((k) => {
      const s = skillSum.get(k);
      return s ? [{ key: k, ...s, rate: rateOf(s.earned, s.max) }] : [];
    }),
    items,
  };
}
