/*
  ================================================================
  1問ずつモードと「間違えた問題の解き直し」の判断
  ================================================================
  docs/spec/03-features.md の3章：
    - 1問ずつモード：分野（category）・細かい分野（subCategory）・難易度（difficulty）で絞り込み、
      条件に合う問題を1問ずつ出す。未解答 → 前回まちがえた → 前回正解した、の順に優先する
    - 解き直し：まちがえた問題のうち、まだ「克服済み」でないものを集めて出す。
      解き直して正解したら、その問題のまちがいの記録を「克服済み」（overcome = true）にする

  対象はプール全体です（2026-11-08 開発者の決定。02-data-model.md 3章）。

  ■ ここに書くもの・書かないもの
    ここにあるのは「どの問題を、どの順に出すか」を決める計算だけです（純粋な関数）。
    DB を読む・書く処理は Lambda（getQuestions・submitSingle・getRetryQuestions）にあります。
    計算を分けておくと、DB がなくても single-mode.test.ts で細かい場合分けを確かめられます。

  ■ 解答の記録（AnswerHistory）
    模擬試験・練習・1問ずつのどれで解いても、1問ごとに1行の記録が残ります。
    同じ問題を何回も解けば、記録も何行にもなります。「前回」は、いちばん新しい記録のことです。
*/

import { z } from "zod";

import {
  ALGORITHM_SUB_CATEGORIES,
  CATEGORIES,
  DIFFICULTIES,
  SECURITY_SUB_CATEGORIES,
  SUB_CATEGORIES_BY_CATEGORY,
  type Category,
  type Choice,
  type Difficulty,
  type SubCategory,
} from "./types/question";

/** 1回の呼び出しで画面に返す問題の数（全部を一度に返すと、通信が重くなるため） */
export const SINGLE_BATCH_SIZE = 10;

// ---------------------------------------------------------------
// 絞り込みの条件
// ---------------------------------------------------------------

/**
 * 絞り込みの条件。null（または省略）は「すべて」。
 *
 * 1つの値の条件（category・subCategory・difficulty）と、いくつかの値の条件（subCategories・difficulties）があります。
 * いくつかの値の条件は、2026-12-01 の UI の見直し（参考：過去問道場の「分野を選択」）で足しました。
 * 画面で、細かい分野や難易度を、チェックでいくつでも組み合わせて選べるようにするためです。
 * 1つの値の条件は、前からある画面や、ブラウザに残っている古い画面のために残しています。
 * 両方が指定されたときは、両方に合う問題だけにします（「かつ」）。
 */
export type QuestionFilter = {
  category: Category | null;
  subCategory: SubCategory | null;
  difficulty: Difficulty | null;
  subCategories: readonly SubCategory[] | null; // このどれかに当てはまる問題（null は「すべて」）
  difficulties: readonly Difficulty[] | null; //   このどれかに当てはまる問題（null は「すべて」）
};

/** 絞り込みに使う、問題の情報（本文のうち分類だけ） */
export type QuestionMeta = {
  id: string;
  category: Category;
  subCategory: SubCategory;
  difficulty: Difficulty;
};

/** 細かい分野のすべての値（アルゴリズムとセキュリティの分を並べたもの。問題本文のスキーマと同じ書き方） */
const ALL_SUB_CATEGORIES = [...ALGORITHM_SUB_CATEGORIES, ...SECURITY_SUB_CATEGORIES] as const;

/*
  画面から届く条件の形のルール（zod）。
  条件は画面から自由に送れるので、決まった値以外は受け付けません。
  （例えば、知らない分野の名前を送っても、DB の検索に変な値が混ざらないようにする）
*/
const difficultySchema = z
  .number()
  .int()
  .refine((d): d is Difficulty => (DIFFICULTIES as readonly number[]).includes(d));

const filterSchema = z.object({
  category: z.enum(CATEGORIES).nullish(),
  subCategory: z.enum(ALL_SUB_CATEGORIES).nullish(),
  difficulty: difficultySchema.nullish(),
  /*
    いくつかの値の条件（2026-12-01）。どの値も、決まった一覧（細かい分野18・難易度3）に入っているものだけを受け付けます。
    - min(1)：空の一覧は「何も選んでいない」なので断る（画面でも、何も選んでいないと開始できない）。
      空を「すべて」と読みかえると、画面の不具合で「何も選んでいないのに全部が出る」ことに気づけないため。
    - max(…)：決まった値の数より長い一覧は断る（同じ値を何万回も並べた大きな値を送られても、処理を重くしないため）。
  */
  subCategories: z.array(z.enum(ALL_SUB_CATEGORIES)).min(1).max(ALL_SUB_CATEGORIES.length).nullish(),
  difficulties: z.array(difficultySchema).min(1).max(DIFFICULTIES.length).nullish(),
});

/**
 * 画面から届いた絞り込みの条件を確かめる。
 *
 * @param value 条件（{ category, subCategory, difficulty, subCategories, difficulties }。どれも省略・null 可）
 * @returns 確かめた条件（省略された項目は null。一覧は、同じ値が2回あっても1回にまとめる）
 * @throws 決まった値以外が入っていればエラー。空の一覧・長すぎる一覧もエラー。分野と細かい分野の組合せがおかしいときもエラー
 */
export function parseFilter(value: unknown): QuestionFilter {
  const parsed = filterSchema.safeParse(value ?? {});
  if (!parsed.success) throw new Error("絞り込みの条件が正しくありません");
  const f: QuestionFilter = {
    category: parsed.data.category ?? null,
    subCategory: parsed.data.subCategory ?? null,
    difficulty: (parsed.data.difficulty as Difficulty | null | undefined) ?? null,
    // new Set(…) ＝ 同じ値をまとめる（["array","array"] → ["array"]）
    subCategories: parsed.data.subCategories ? [...new Set(parsed.data.subCategories)] : null,
    difficulties: parsed.data.difficulties ? [...new Set(parsed.data.difficulties as Difficulty[])] : null,
  };
  // 例：分野が「セキュリティ」なのに、細かい分野が「配列」になっている
  if (
    f.category &&
    f.subCategory &&
    !SUB_CATEGORIES_BY_CATEGORY[f.category].includes(f.subCategory)
  ) {
    throw new Error("分野と細かい分野の組合せが正しくありません");
  }
  return f;
}

/**
 * 問題が条件に合うか。
 *
 * @param q 問題の分類
 * @param f 条件
 */
export function matchesFilter(q: QuestionMeta, f: QuestionFilter): boolean {
  return (
    (f.category === null || q.category === f.category) &&
    (f.subCategory === null || q.subCategory === f.subCategory) &&
    (f.difficulty === null || q.difficulty === f.difficulty) &&
    (f.subCategories === null || f.subCategories.includes(q.subCategory)) &&
    (f.difficulties === null || f.difficulties.includes(q.difficulty))
  );
}

/** プール全体の、細かい分野ごと・難易度ごとの問題の数（画面のチェックの枠の横に出す） */
export type PoolCounts = {
  subCategory: Partial<Record<SubCategory, number>>;
  difficulty: Partial<Record<Difficulty, number>>;
};

/**
 * 問題の分類から、細かい分野ごと・難易度ごとの問題の数を数える（2026-12-01）。
 * 画面の「配列 12問」のような表示に使います。数えるのは本文側の分類（分野・難易度）だけで、
 * 正解・解説には触れません（CLAUDE.md の「絶対に守るルール」1）。
 *
 * @param metas 問題の分類の一覧
 * @returns 細かい分野ごと・難易度ごとの数（1問もない値は入らない）
 */
export function countPool(metas: readonly QuestionMeta[]): PoolCounts {
  const counts: PoolCounts = { subCategory: {}, difficulty: {} };
  for (const q of metas) {
    counts.subCategory[q.subCategory] = (counts.subCategory[q.subCategory] ?? 0) + 1;
    counts.difficulty[q.difficulty] = (counts.difficulty[q.difficulty] ?? 0) + 1;
  }
  return counts;
}

// ---------------------------------------------------------------
// 出す順番
// ---------------------------------------------------------------

/** 解答の記録1行分（AnswerHistory のうち、ここで使う項目） */
export type HistoryRow = {
  id: string;
  questionId: string;
  correct: boolean;
  answeredAt: string; // ISO 形式の日時。文字の順に並べると、時刻の順になる
  overcome?: boolean | null;
  // どのモードで解いたか（"mock"・"practice"・"single"）。マイページの「1問ずつの記録」（shared/single-stats.ts）で使う。
  // 出す順番の計算では使わない（どのモードで解いた記録も「前回」として扱うため）
  mode?: string | null;
};

/** 問題ごとの、その人の状況 */
export type QuestionProgress = "unanswered" | "wrong" | "correct";

/**
 * 問題ごとに、いちばん新しい記録を取り出す。
 *
 * @param history その人の解答の記録（順番は問わない）
 * @returns 問題ID → いちばん新しい記録
 */
export function latestByQuestion(history: readonly HistoryRow[]): Map<string, HistoryRow> {
  const latest = new Map<string, HistoryRow>();
  for (const row of history) {
    const prev = latest.get(row.questionId);
    if (!prev || row.answeredAt > prev.answeredAt) latest.set(row.questionId, row);
  }
  return latest;
}

/**
 * 1問ずつモードで出す順番を決める。
 *
 * 優先する順：
 *   1. 未解答（一度も解いていない）… ID の順
 *   2. 前回まちがえた               … まちがえたのが古い順（間があいたものから解き直す）
 *   3. 前回正解した                 … 解いたのが古い順
 *
 * @param questions 条件に合う問題
 * @param history その人の解答の記録
 * @returns 出す順に並べた問題IDと、それぞれの状況
 */
export function orderForSingle(
  questions: readonly QuestionMeta[],
  history: readonly HistoryRow[],
): { id: string; progress: QuestionProgress }[] {
  const latest = latestByQuestion(history);
  const rank: Record<QuestionProgress, number> = { unanswered: 0, wrong: 1, correct: 2 };

  return questions
    .map((q) => {
      const row = latest.get(q.id);
      const progress: QuestionProgress = !row ? "unanswered" : row.correct ? "correct" : "wrong";
      return { id: q.id, progress, answeredAt: row?.answeredAt ?? "" };
    })
    .sort(
      (a, b) =>
        rank[a.progress] - rank[b.progress] || a.answeredAt.localeCompare(b.answeredAt) || a.id.localeCompare(b.id),
    )
    .map(({ id, progress }) => ({ id, progress }));
}

// ---------------------------------------------------------------
// 出し方（2026-11-29 開発者の依頼「ランダム・未解答・間違えた問題と、どのような問題を解くか選べるように」）
// ---------------------------------------------------------------

/** 出し方（画面の選択肢と、Lambda が受け取る値）。AWS AI のアプリ（packages/aif-core/src/single.ts）とそろえている */
export const SINGLE_ORDERS = [
  { id: "recommended", label: "おすすめ順（未解答 → 間違えた → 正解した）" },
  { id: "random", label: "ランダム" },
  { id: "unanswered", label: "未解答の問題だけ" },
  { id: "wrong", label: "前回間違えた問題だけ" },
] as const;

/** 出し方の型 */
export type SingleOrder = (typeof SINGLE_ORDERS)[number]["id"];

/**
 * 画面から届いた出し方を確かめる（画面から届く値は書き換えられるので、知っている値だけを受け付ける）。
 *
 * @param raw 届いた値
 * @returns 出し方。省略なら "recommended"、知らない値なら null（Lambda はエラーにする）
 */
export function parseSingleOrder(raw: unknown): SingleOrder | null {
  if (raw === null || raw === undefined || raw === "") return "recommended";
  return SINGLE_ORDERS.some((o) => o.id === raw) ? (raw as SingleOrder) : null;
}

/**
 * その出し方で「未解答の問題の順番」（順番どおり／ランダム）を選べるか（2026-12-06 開発者の依頼）。
 * 未解答の問題を並べるのは、おすすめ順（先頭が未解答）と未解答だけの2つだけなので、この2つで true。
 * 画面ではこの2つのときだけ選択を出し、サーバーもこの2つのときだけ値を使います。
 *
 * @param order 出し方
 * @returns 選べるなら true
 */
export function canShuffleUnanswered(order: SingleOrder): boolean {
  return order === "recommended" || order === "unanswered";
}

/**
 * 画面から届いた「未解答の問題をランダムにするか」を確かめる（2026-12-06）。
 * 画面から届く値は書き換えられるので、true・false（と省略）だけを受け付けます。
 *
 * @param raw 届いた値
 * @returns ランダムにするなら true。省略なら false（順番どおり＝今までの動き）。それ以外の値なら null（API はエラーにする）
 */
export function parseShuffle(raw: unknown): boolean | null {
  if (raw === null || raw === undefined) return false;
  return typeof raw === "boolean" ? raw : null;
}

/**
 * 並びを、でたらめな順に並べかえた新しい並びを返す（フィッシャー–イェーツのシャッフル）。
 * 後ろから1つずつ「まだ決まっていない部分のどれか」と入れかえる方法で、どの並びも同じ確率で出ます。
 *
 * @param list 元の並び（書き換えない）
 * @param random 0 以上 1 未満の数を返す関数（ふつうは Math.random。テストでは決まった数を返す関数）
 * @returns 並べかえた新しい並び
 */
export function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * おすすめ順の並び（orderForSingle の結果）を、選んだ出し方に合わせて並べかえる・絞る。
 *
 * 未解答の問題の順番（2026-12-06）：shuffleUnanswered が true なら、おすすめ順・未解答だけのとき、
 * 未解答の問題のまとまりの中だけを、でたらめな順にします。おすすめ順の「→ 間違えた → 正解した」の部分は今のままです
 * （復習の順番は崩さないため）。ほかの出し方（ランダム・間違えただけ）では使いません。
 *
 * @param ordered orderForSingle の結果
 * @param order 出し方
 * @param shuffleUnanswered 未解答の問題を、でたらめな順にするか（省略なら順番どおり）
 * @param random ランダムのときに使う関数
 * @returns 出す順の並び（未解答だけ・間違えただけのときは、当てはまるものだけ）
 */
export function applySingleOrder<T extends { progress: QuestionProgress }>(
  ordered: readonly T[],
  order: SingleOrder,
  shuffleUnanswered = false,
  random: () => number = Math.random,
): T[] {
  const unanswered = ordered.filter((x) => x.progress === "unanswered");
  // 未解答のまとまりを並べかえるか（選べる出し方で、ランダムを選んだときだけ）
  const shuffling = shuffleUnanswered && canShuffleUnanswered(order);
  switch (order) {
    case "random":
      return shuffle(ordered, random);
    case "unanswered":
      return shuffling ? shuffle(unanswered, random) : unanswered;
    case "wrong":
      return ordered.filter((x) => x.progress === "wrong");
    default:
      // 順番どおりなら、今までどおり受け取った並びのまま。
      // ランダムなら、未解答のまとまりを並べかえて先頭に置き、そのあとは受け取った順（間違えた → 正解した）のまま
      return shuffling ? [...shuffle(unanswered, random), ...ordered.filter((x) => x.progress !== "unanswered")] : [...ordered];
  }
}

// ---------------------------------------------------------------
// 間違えた問題の解き直し
// ---------------------------------------------------------------

/**
 * 解き直しの対象（まちがえたまま、まだ克服していない問題）を、出す順に返す。
 *
 * 「まちがえた記録のうち、overcome が true でないものが1行でもある問題」が対象です。
 * 解き直して正解すると、submitSingle がその問題のまちがいの記録をすべて overcome = true にするので、
 * 対象から外れます。そのあとまた別のところでまちがえれば、新しい記録で再び対象になります。
 *
 * 順番は、まちがえたのが古い順（最後にまちがえた日時で比べる）。
 *
 * @param history その人の解答の記録
 * @returns 問題IDの一覧
 */
export function retryQuestionIds(history: readonly HistoryRow[]): string[] {
  const lastWrongAt = new Map<string, string>();
  for (const row of history) {
    if (row.correct || row.overcome) continue;
    const prev = lastWrongAt.get(row.questionId);
    if (!prev || row.answeredAt > prev) lastWrongAt.set(row.questionId, row.answeredAt);
  }
  return [...lastWrongAt]
    .sort(([idA, a], [idB, b]) => a.localeCompare(b) || idA.localeCompare(idB))
    .map(([id]) => id);
}

/**
 * 正解したときに「克服済み」にする記録を選ぶ。
 *
 * @param history その人の解答の記録
 * @param questionId 正解した問題
 * @returns overcome = true に書き換える記録の id（まちがえていて、まだ克服済みでないもの）
 */
export function rowsToOvercome(history: readonly HistoryRow[], questionId: string): string[] {
  return history.filter((r) => r.questionId === questionId && !r.correct && !r.overcome).map((r) => r.id);
}

// ---------------------------------------------------------------
// この回の結果のまとめ（2026-11-29 開発者の依頼「終了ボタンを押したら、解いた問題や正答率などを表示する」）
// ---------------------------------------------------------------

/**
 * この回で解いた1問分の記録（画面の中だけで持つ）。
 * 解いた記録そのものは、解答のたびに submitSingle がサーバーに保存しているので、これは「結果の画面に出すため」の控えです。
 * 正解の記号（answer）は、採点のあとにサーバーから届いたものだけを入れます（先に届くことはない）。
 */
export type SingleRecord = {
  questionId: string;
  category: Category;
  subCategory: SubCategory;
  difficulty: Difficulty;
  chosen: Choice; //  選んだ答え
  answer: Choice; //  正解の記号
  correct: boolean;
};

/** この回の結果のまとめ */
export type SingleSummary = {
  answered: number; //       解いた数
  correct: number; //        正解した数
  rate: number | null; //    正答率（%。小数点以下を四捨五入した整数）。1問も解いていなければ null
};

/**
 * この回で解いた問題の記録から、解いた数・正解数・正答率を出す。
 *
 * 正答率は「正解数 ÷ 解いた数 × 100」を四捨五入した整数（%）です。
 * 1問も解いていないときに 0 で割ると NaN（数ではない値）になるので、そのときは null を返し、
 * 画面では「まだ解いていません」と出します（0% と出すと、全部まちがえたように見えてしまうため）。
 *
 * @param records この回で解いた問題の記録（correct だけを使う）
 * @returns 解いた数・正解数・正答率
 */
export function summarizeSingle(records: readonly Pick<SingleRecord, "correct">[]): SingleSummary {
  const answered = records.length;
  const correct = records.filter((r) => r.correct).length;
  return { answered, correct, rate: answered === 0 ? null : Math.round((correct / answered) * 100) };
}
