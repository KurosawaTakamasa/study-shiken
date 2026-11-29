/*
  ================================================================
  用語の4択クイズの問題を作る（純粋な関数）
  ================================================================
  2つの向きがあります。
    meaning-to-term … 意味（短い定義）を見て、用語を4つから選ぶ
    term-to-meaning … 用語を見て、意味を4つから選ぶ

  ■ 誤答（正解でない3つの選択肢）の選び方
    でたらめに選ぶと「明らかに違う」選択肢ばかりになり、覚えたかどうかを確かめにくいので、次の順に選びます。
      1. まちがえやすい用語（データの confusables。例：同化 ⇔ 異化）
      2. 同じレクチャーの用語
      3. 同じ章の用語
      4. ほかの章の用語（同じ章の用語が足りないとき）
    同じ段の中では、毎回ちがう順になるよう、ならべ替え（シャッフル）してから選びます。

  ■ 乱数を外から渡せるようにしている理由
    Math.random() をそのまま使うと、テストのたびに結果が変わって確かめられません。
    乱数を作る関数（rand）を引数で受け取れば、テストでは「決まった並びの乱数」（seededRandom）を渡して、同じ結果を確かめられます。
*/

/** クイズに使う用語の項目（画面に送る用語のデータのうち、クイズに要るものだけ） */
export type QuizTerm = {
  slug: string;
  term: string;
  meaning: string;
  field: number;
  lec: string;
  /** まちがえやすい用語の slug（データの名前から結んだもの。データにない用語は入らない） */
  confusables: string[];
};

/** クイズの向き */
export type QuizDirection = "meaning-to-term" | "term-to-meaning";

/** クイズ1問 */
export type QuizItem = {
  /** 答えの用語の slug */
  slug: string;
  direction: QuizDirection;
  /** 問いに出す文（意味、または用語） */
  prompt: string;
  /** 選択肢（4つ。slug と画面に出す文） */
  choices: { slug: string; text: string }[];
  /** 正解の選択肢の位置（0〜3） */
  answer: number;
};

/** 乱数を作る関数（0以上1未満の数を返す。Math.random と同じ形） */
export type Rand = () => number;

/**
 * 決まった並びの乱数を作る（テスト用。mulberry32 という短い計算のしかた）。
 * 同じ seed からは、いつも同じ並びの数が出ます。
 *
 * @param seed 種の数
 * @returns 乱数を作る関数
 */
export function seededRandom(seed: number): Rand {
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
 * 並びをならべ替えた新しい並びを返す（フィッシャー–イェーツのシャッフル。元の並びは変えない）。
 *
 * @param list 元の並び
 * @param rand 乱数を作る関数
 */
export function shuffle<T>(list: readonly T[], rand: Rand = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 誤答に使う用語を選ぶ。
 *
 * @param target 答えの用語
 * @param pool 誤答を選ぶもとの用語（ふつうはすべての用語）
 * @param count いくつ選ぶか（4択なら3）
 * @param rand 乱数を作る関数
 * @returns 誤答の用語（答えと同じ用語・同じ文の用語は入らない）
 */
export function pickDistractors(target: QuizTerm, pool: readonly QuizTerm[], count: number, rand: Rand = Math.random): QuizTerm[] {
  const others = pool.filter((t) => t.slug !== target.slug && t.term !== target.term && t.meaning !== target.meaning);
  const tiers = [
    others.filter((t) => target.confusables.includes(t.slug) || t.confusables.includes(target.slug)),
    others.filter((t) => t.lec === target.lec),
    others.filter((t) => t.field === target.field),
    others,
  ];
  const out: QuizTerm[] = [];
  for (const tier of tiers) {
    for (const t of shuffle(tier, rand)) {
      if (out.length >= count) return out;
      if (!out.some((o) => o.slug === t.slug)) out.push(t);
    }
  }
  return out;
}

/**
 * クイズ1問を作る。
 *
 * @param target 答えの用語
 * @param pool 誤答を選ぶもとの用語
 * @param direction クイズの向き
 * @param rand 乱数を作る関数
 * @returns クイズ1問（選択肢は最大4つ。用語が4つより少なければ、その数）
 */
export function buildQuizItem(target: QuizTerm, pool: readonly QuizTerm[], direction: QuizDirection, rand: Rand = Math.random): QuizItem {
  const picked = shuffle([target, ...pickDistractors(target, pool, 3, rand)], rand);
  const text = (t: QuizTerm) => (direction === "meaning-to-term" ? t.term : t.meaning);
  return {
    slug: target.slug,
    direction,
    prompt: direction === "meaning-to-term" ? target.meaning : target.term,
    choices: picked.map((t) => ({ slug: t.slug, text: text(t) })),
    answer: picked.findIndex((t) => t.slug === target.slug),
  };
}
