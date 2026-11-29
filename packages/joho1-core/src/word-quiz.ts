/*
  ================================================================
  用語の4択クイズを作る
  ================================================================
  2つの形があります。
    meaning-to-term … 意味を読んで、合う用語を4つから選ぶ
    term-to-meaning … 用語を見て、合う意味を4つから選ぶ
  誤答の選択肢（正解でない3つ）は、でたらめに選ぶと簡単すぎて練習にならないので、次の順に選びます。
    1. まちがえやすい用語（その用語の confusables）
    2. 同じ主な論点の用語
    3. 論点が1つでも重なる用語
    4. 同じ分野の用語
    5. それ以外の用語
  同じ段の中では、乱数で並べかえて選びます（毎回同じ組にならないように）。

  ■ 乱数を引数で受け取る
    Math.random() を中で直接使うと、単体テストで結果が決まらないので、乱数の関数（rng）を引数で受け取ります。
    テストでは、種（seed）を決めると毎回同じ数の並びを返す makeRng を使います。
*/

import { findTopic } from "./topics";
import type { Word } from "./word-types";

/**
 * 4択を作るのに要る、用語の項目だけ（出典・例などは要らない）。
 * 画面には、この項目だけに減らした用語を渡します（ブラウザに送るデータを小さくして、ページを軽くするため）。
 */
export type QuizWord = Pick<Word, "slug" | "term" | "meaning" | "topics" | "confusables">;

/** クイズの形 */
export type QuizMode = "meaning-to-term" | "term-to-meaning";

/** 選択肢1つ（slug はその選択肢の用語。画面で、正解・まちがいの用語のページへリンクするのに使う） */
export type QuizChoice = { slug: string; text: string };

/** 4択の問題1つ */
export type QuizQuestion = {
  /** 正解の用語の slug */
  slug: string;
  mode: QuizMode;
  /** 問いの文（意味、または用語） */
  prompt: string;
  /** 選択肢（4つ。用語が4つより少ないときは、その数） */
  choices: QuizChoice[];
  /** 正解の選択肢の位置（0 から） */
  answerIndex: number;
};

/** 0 以上 1 未満の数を返す関数（Math.random と同じ形） */
export type Rng = () => number;

/**
 * 種（seed）から、決まった並びの乱数を返す関数を作る（mulberry32 という短い計算のしかた）。
 * 同じ種なら、何回動かしても同じ並びになります（テストで結果を決めるため）。
 *
 * @param seed 種（整数）
 * @returns 乱数の関数
 */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 並びを乱数で並べかえる（フィッシャー–イェーツのシャッフル。どの並びも同じ確からしさで出る）。
 *
 * @param list 並べかえる並び（書き換えない）
 * @param rng 乱数の関数
 * @returns 並べかえた新しい並び
 */
export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 誤答の選択肢にする用語を選ぶ（選び方の順は、ファイルの先頭の説明）。
 *
 * @param word 正解の用語
 * @param all すべての用語
 * @param count 選ぶ数
 * @param rng 乱数の関数
 * @returns 誤答の用語（count 個。用語が足りなければ、あるだけ）
 */
export function pickDistractors<W extends QuizWord>(word: W, all: readonly W[], count: number, rng: Rng): W[] {
  const area = (w: QuizWord) => findTopic(w.topics[0] ?? "")?.area;
  /*
    正解と同じ用語・同じ意味のものは選ばない（同じ答えが2つあると、どちらも正しくなってしまうため）。
  */
  const candidates = all.filter((w) => w.slug !== word.slug && w.term !== word.term && w.meaning !== word.meaning);
  const tier = (w: QuizWord): number => {
    if (word.confusables.includes(w.slug) || w.confusables.includes(word.slug)) return 0;
    if (w.topics[0] === word.topics[0]) return 1;
    if (w.topics.some((t) => word.topics.includes(t))) return 2;
    if (area(w) === area(word)) return 3;
    return 4;
  };
  const picked: W[] = [];
  for (let t = 0; t <= 4 && picked.length < count; t++) {
    const inTier = shuffle(
      candidates.filter((w) => tier(w) === t),
      rng,
    );
    picked.push(...inTier.slice(0, count - picked.length));
  }
  return picked;
}

/**
 * 4択の問題を1つ作る。
 *
 * @param word 正解の用語
 * @param all すべての用語（誤答の選択肢をここから選ぶ）
 * @param mode クイズの形
 * @param rng 乱数の関数
 * @returns 問題
 */
export function buildQuestion<W extends QuizWord>(word: W, all: readonly W[], mode: QuizMode, rng: Rng): QuizQuestion {
  const text = (w: QuizWord) => (mode === "meaning-to-term" ? w.term : w.meaning);
  const options = shuffle([word, ...pickDistractors(word, all, 3, rng)], rng);
  return {
    slug: word.slug,
    mode,
    prompt: mode === "meaning-to-term" ? word.meaning : word.term,
    choices: options.map((w) => ({ slug: w.slug, text: text(w) })),
    answerIndex: options.indexOf(word),
  };
}
