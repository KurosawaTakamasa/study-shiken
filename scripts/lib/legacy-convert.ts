/*
  ================================================================
  既存の問題（2026_ymg_fe）を、新しい形（QuestionBody / QuestionKey）に変換する関数
  ================================================================
  ファイルの読み書きは scripts/import-legacy.ts が行い、ここでは「データの変換」だけを行います。
  変換を純粋な関数（引数だけから結果が決まり、ファイルなどに触れない関数）に分けておくと、
  単体テスト（legacy-convert.test.ts）で、実際のファイルがなくても正しさを確かめられます。

  変換の決まり（docs/spec/02-data-model.md 1-1、06-question-pool.md 2章）：
    field：アルゴリズム → algorithm、情報セキュリティ → security
    level：基礎 → 1、基礎～応用 → 2、応用 → 3
    問題ID：分野ごとに、出てきた順に alg-0001〜、sec-0001〜
    subCategory：まだ分類していないので "unclassified"（M8 で1問ずつ付ける）
    status："verified"（学校用アプリを作ったとき、別の言語で再現して正解を確かめているため）
*/

import { countOptions, findAnswerGroups } from "../../shared/question-blocks";
import {
  UNCLASSIFIED,
  type Block,
  type Category,
  type Choice,
  type Difficulty,
  type ExplBlock,
  type QuestionBody,
  type QuestionKey,
} from "../../shared/types/question";

// ----------------------------------------------------------------
// 既存データの形
// ----------------------------------------------------------------

/** 既存リポジトリの1問分のデータ（本文と正解・解説が1つにまとまっている） */
export type LegacyQuestion = {
  field: string; //  "アルゴリズム" / "情報セキュリティ"
  level: string; //  "基礎" / "基礎～応用" / "応用"
  theme: string;
  answer: Choice;
  blocks: Block[];
  aim: string;
  expl: ExplBlock[];
  choiceNotes: [Choice, string][];
};

/** 既存リポジトリの1セット分のデータ（CBT.addSet に渡されているもの） */
export type LegacySet = {
  id: string; //       例："mini-01"
  group: string; //    "sample" / "mini" / "full"
  title: string; //    例："5問ミニテスト 第1回"
  minutes: number; //  標準の試験時間（分）
  questions: LegacyQuestion[];
};

// ----------------------------------------------------------------
// 変換の結果の形
// ----------------------------------------------------------------

/** 元のセットのまとまり（M1 では、仮のセットとしてこのまとまりを使う） */
export type LegacySetEntry = {
  id: string;
  group: string;
  title: string;
  minutes: number;
  questionIds: string[]; // このセットの問題の、新しい問題ID（問1から順に）
};

/** 対応表（content/questions/legacy-map.json に保存する） */
export type LegacyMap = {
  sets: LegacySetEntry[];
  // 新しい問題ID → 元のセットIDと問題番号。例："alg-0001": { set: "sample-01", no: 1 }
  questions: Record<string, { set: string; no: number }>;
};

/** 変換の結果 */
export type ConvertResult = {
  bodies: QuestionBody[];
  keys: QuestionKey[];
  map: LegacyMap;
};

// ----------------------------------------------------------------
// 1つずつの変換
// ----------------------------------------------------------------

/**
 * 既存データの分野（日本語）を、新しい分野の値に直す。
 * 知らない値が来たら、黙って進めずにエラーで止める（取り込みのミスに気づけるように）。
 */
export function toCategory(field: string): Category {
  if (field === "アルゴリズム") return "algorithm";
  if (field === "情報セキュリティ") return "security";
  throw new Error(`知らない分野です: ${field}`);
}

/**
 * 既存データの難易度（日本語）を、1〜3 の数字に直す。
 * 「基礎～応用」の「～」は、データでは全角チルダ（U+FF5E）だが、
 * 見た目がそっくりな波ダッシュ「〜」（U+301C）で書かれることもあるので、両方を受け付ける。
 */
export function toDifficulty(level: string): Difficulty {
  if (level === "基礎") return 1;
  if (level === "基礎～応用" || level === "基礎〜応用") return 2;
  if (level === "応用") return 3;
  throw new Error(`知らない難易度です: ${level}`);
}

/**
 * 新しい問題IDを作る。例：("algorithm", 1) → "alg-0001"
 * padStart(4, "0") は「4桁になるまで左に 0 を足す」という意味。
 */
export function makeQuestionId(category: Category, n: number): string {
  const prefix = category === "algorithm" ? "alg" : "sec";
  return `${prefix}-${String(n).padStart(4, "0")}`;
}

// ----------------------------------------------------------------
// まとめて変換
// ----------------------------------------------------------------

/**
 * 既存のセットの配列を、問題本文・正解解説・対応表に変換する。
 *
 * @param sets 既存のセット（sets.js に書かれた順に並べたもの。この順で問題IDを振る）
 * @returns 変換した本文・正解解説・対応表
 */
export function convertLegacySets(sets: LegacySet[]): ConvertResult {
  const bodies: QuestionBody[] = [];
  const keys: QuestionKey[] = [];
  const map: LegacyMap = { sets: [], questions: {} };

  // 分野ごとに、何問目まで番号を振ったかを数えておく
  const counters: Record<Category, number> = { algorithm: 0, security: 0 };

  for (const set of sets) {
    const questionIds: string[] = [];

    /*
      forEach((q, i) => ...) の q は1問分のデータ、i は 0 から始まる番号。
      問題番号（問1、問2…）は i + 1 になる。
    */
    set.questions.forEach((q, i) => {
      const category = toCategory(q.field);
      counters[category] += 1;
      const id = makeQuestionId(category, counters[category]);

      // 選択肢の数は、解答群の部品から数える。解答群がちょうど1つでなければ、データの誤りとして止める
      const groups = findAnswerGroups(q.blocks);
      if (groups.length !== 1) {
        throw new Error(`${set.id} の問${i + 1}：解答群が ${groups.length} 個あります（1個のはず）`);
      }

      bodies.push({
        id,
        source: "legacy",
        category,
        subCategory: UNCLASSIFIED,
        difficulty: toDifficulty(q.level),
        theme: q.theme,
        blocks: q.blocks,
        optionCount: countOptions(groups[0]),
        status: "verified",
      });

      keys.push({
        id,
        answer: q.answer,
        aim: q.aim,
        expl: q.expl,
        choiceNotes: q.choiceNotes,
      });

      questionIds.push(id);
      map.questions[id] = { set: set.id, no: i + 1 };
    });

    map.sets.push({
      id: set.id,
      group: set.group,
      title: set.title,
      minutes: set.minutes,
      questionIds,
    });
  }

  return { bodies, keys, map };
}
