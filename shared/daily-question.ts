/*
  ================================================================
  今日のおすすめ問題（M11）：その日に出す1問を選ぶ
  ================================================================
  トップページの「今日のおすすめ問題」で、その日に解く1問を決める関数をまとめたファイルです。
  仕様は 03-features.md 6章・02-data-model.md 2-4。
  （SNS で配信している「今日の1問」〈/q、配信専用の問題 sns-xxxx〉とは別のものです。
    名前が混ざらないよう、画面では「今日のおすすめ問題」と呼びます。2026-11-22 開発者の決定）

  ■ 選び方
    1. ログインしていて、昨日までに10問以上解いた人 … 苦手分野から（reason: "weak"）
         - 細かい分野（subCategory）ごとの正答率を出し、低い順に見る
         - その分野の「まだ解いていない問題」か「間違えたまま克服していない問題」から1問
         - その分野に候補がなければ、次に正答率の低い分野へ
    2. それ以外（ゲスト、解いた問題が10問未満の人、苦手分野に候補が1つもない人）
         … 決まった範囲（ゲストが解ける模擬試験 第1〜3回）の問題から、日付ごとに1問（reason: "daily"）

  ■ 同じ日なら、何度開いても同じ問題にする
    - 苦手分野は「昨日までの記録」で決めます。今日の記録まで使うと、今日1問解いただけで
      苦手分野や候補が変わり、開き直すたびに別の問題になってしまうためです。
    - 候補が何問かあるときは、「利用者・日付・問題ID」から計算した数（ハッシュ）が最も小さい問題を選びます。
      乱数（Math.random）を使わないので、同じ人・同じ日なら必ず同じ問題になります。

  ■ 範囲の問題（2.）を、日ごとにどう回すか
    範囲の問題を「問題IDのハッシュ」の順に並べ、日付の通し番号で1つずつ進めます。
    ID の順のままだと、アルゴリズムの問題が何十日も続いたあとにセキュリティの問題が続くので、
    ハッシュの順で混ぜます。並べ方は決まっているので、範囲の問題の数の日数のあいだ、同じ問題は出ません。

  画面・DB に触れない純粋な関数なので、daily-question.test.ts で単体テストしています。
  Lambda（getDailyQuestion・submitDailyQuestion）から使います。
*/

import { jstDate } from "./date";
import { GUEST_SET_LIMIT } from "./guest-access";
import { latestByQuestion, type HistoryRow, type QuestionMeta } from "./single-mode";
import type { QuestionBody, SubCategory } from "./types/question";

/** 苦手分野から選ぶのに必要な、昨日までに解いた問題の数（解答の記録の行数）。これより少なければ範囲の問題から出す */
export const DAILY_MIN_HISTORY = 10;

/** どうやって選んだか。weak＝苦手分野から、daily＝決まった範囲から日付ごとに */
export type DailyReason = "weak" | "daily";

/** 選んだ結果 */
export type DailyPick = {
  questionId: string;
  reason: DailyReason;
  /** 苦手分野から選んだときの分野。範囲から選んだときは null */
  subCategory: SubCategory | null;
};

/**
 * 範囲の問題を取り出すセットの ID（ゲストが解ける模擬試験の回。今は第1〜3回）。
 * ゲストが解ける回の数（GUEST_SET_LIMIT）から作るので、そちらを変えれば、ここも一緒に変わります。
 *
 * @returns 例：["mock-01", "mock-02", "mock-03"]
 */
export function dailyPoolSetIds(): string[] {
  return Array.from({ length: GUEST_SET_LIMIT.mock }, (_, i) => `mock-${String(i + 1).padStart(2, "0")}`);
}

/**
 * いくつかのセットの問題IDを、重なりを除いて1つの一覧にする（ID の順）。
 *
 * @param sets セット（questionIds だけを使う）
 * @returns 範囲の問題IDの一覧
 */
export function dailyPool(sets: readonly { questionIds: readonly string[] }[]): string[] {
  return [...new Set(sets.flatMap((s) => s.questionIds))].sort();
}

/**
 * 文字列から、決まった 0〜4294967295 の数を作る（ハッシュ関数）。
 * ハッシュ関数 ＝ 同じ文字列からは必ず同じ数を作り、少し違う文字列からはまったく違う数を作る計算。
 * 暗号のための強さは要らない（並べ替えに使うだけ）ので、短くて読める計算にしています。
 *
 * 1. FNV-1a：1文字ずつ「xor してから決まった数をかける」をくり返す
 * 2. 仕上げ（MurmurHash3 の fmix32）：桁をずらして xor し、かけ算する、をくり返して全体を混ぜる
 * 2. がないと、"alg-0001" と "alg-0002" のように最後の文字だけ違う文字列で、上の桁がほとんど同じになり、
 *    並べたときに似た ID が固まってしまいました（単体テストで見つけた）。
 *
 * @param text 文字列
 * @returns 32ビットの符号なし整数
 */
export function hash32(text: string): number {
  let h = 0x811c9dc5; // FNV-1a の決まった初めの値
  for (const ch of text) {
    h ^= ch.codePointAt(0)!;
    // Math.imul ＝ 32ビットの整数としてかけ算する（普通の * だと桁があふれて小数になるため）
    h = Math.imul(h, 0x01000193);
  }
  // 仕上げ。>>> ＝ 右に桁をずらす（左は 0 で埋める）、^= ＝ xor して入れ直す
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0; // >>> 0 ＝ 符号なし（0 以上）の整数に直す
}

/**
 * 日付の通し番号（1970-01-01 を 0 とした日数）。日ごとに1つずつ進めるのに使う。
 *
 * @param date 日本の日付 "YYYY-MM-DD"
 */
export function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / (24 * 60 * 60 * 1000));
}

/**
 * 範囲の問題から、その日の1問を選ぶ。
 *
 * @param pool 範囲の問題IDの一覧（dailyPool の結果）
 * @param date 日本の日付 "YYYY-MM-DD"
 * @returns 問題ID。範囲が空なら null
 */
export function pickPoolQuestion(pool: readonly string[], date: string): string | null {
  if (pool.length === 0) return null;
  const order = [...pool].sort((a, b) => hash32(a) - hash32(b) || a.localeCompare(b));
  // % ＝ 割った余り。日付の通し番号を問題の数で割った余りを、並べた中の位置にする
  return order[dayNumber(date) % order.length];
}

/**
 * 今日より前（昨日まで）の記録だけを取り出す。苦手分野を「昨日までの記録」で決めるため。
 *
 * @param history 解答の記録
 * @param today 日本の今日の日付 "YYYY-MM-DD"
 */
export function historyBefore(history: readonly HistoryRow[], today: string): HistoryRow[] {
  return history.filter((row) => jstDate(new Date(row.answeredAt)) < today);
}

/**
 * 細かい分野を、正答率の低い順に並べる（解いたことのある分野だけ）。
 *
 * 正答率が同じときは、解いた数が多い分野を先にする（たくさん解いても正答率が低い分野のほうが、
 * たまたま1問まちがえた分野より「苦手」といえるため）。それも同じなら分野の名前の順。
 * 問題プールにない問題（外した問題など）の記録は数えない。
 *
 * @param history 解答の記録（昨日までの分）
 * @param metas すべての問題の分類
 * @returns 細かい分野の一覧
 */
export function weakSubCategories(history: readonly HistoryRow[], metas: readonly QuestionMeta[]): SubCategory[] {
  const subOf = new Map(metas.map((m) => [m.id, m.subCategory]));
  const tally = new Map<SubCategory, { answered: number; correct: number }>();
  for (const row of history) {
    const sub = subOf.get(row.questionId);
    if (!sub) continue;
    const t = tally.get(sub) ?? { answered: 0, correct: 0 };
    t.answered += 1;
    if (row.correct) t.correct += 1;
    tally.set(sub, t);
  }
  return [...tally]
    .sort(
      ([nameA, a], [nameB, b]) =>
        a.correct / a.answered - b.correct / b.answered || b.answered - a.answered || nameA.localeCompare(nameB),
    )
    .map(([name]) => name);
}

/**
 * 苦手分野から、その日の1問を選ぶ。
 *
 * @param history 解答の記録（昨日までの分）
 * @param metas すべての問題の分類
 * @param seed 選ぶ問題を人ごと・日ごとに変えるための文字列（「sub#日付」）
 * @returns 選んだ結果。どの苦手分野にも候補がなければ null
 */
export function pickWeakQuestion(
  history: readonly HistoryRow[],
  metas: readonly QuestionMeta[],
  seed: string,
): DailyPick | null {
  const latest = latestByQuestion(history);
  // 間違えたまま克服していない記録がある問題（解き直しの対象と同じ考え方。single-mode.ts の retryQuestionIds）
  const notOvercome = new Set(history.filter((r) => !r.correct && !r.overcome).map((r) => r.questionId));

  for (const subCategory of weakSubCategories(history, metas)) {
    const candidates = metas
      .filter((m) => m.subCategory === subCategory)
      .filter((m) => !latest.has(m.id) || notOvercome.has(m.id))
      .map((m) => m.id);
    if (candidates.length === 0) continue;
    const questionId = candidates.reduce((best, id) =>
      hash32(`${seed}#${id}`) < hash32(`${seed}#${best}`) ? id : best,
    );
    return { questionId, reason: "weak", subCategory };
  }
  return null;
}

/**
 * 今日のおすすめ問題を選ぶ（上の決まりをまとめたもの）。
 *
 * @param input.today 日本の今日の日付 "YYYY-MM-DD"
 * @param input.sub ログインしている人の sub。ゲストなら null
 * @param input.history その人の解答の記録（全部。ゲストなら空）
 * @param input.metas すべての問題の分類（ゲストなら空でよい）
 * @param input.pool 範囲の問題IDの一覧
 * @returns 選んだ結果。範囲も空で選べないときは null
 */
export function chooseDailyQuestion(input: {
  today: string;
  sub: string | null;
  history: readonly HistoryRow[];
  metas: readonly QuestionMeta[];
  pool: readonly string[];
}): DailyPick | null {
  const { today, sub, history, metas, pool } = input;
  if (sub) {
    const before = historyBefore(history, today);
    if (before.length >= DAILY_MIN_HISTORY) {
      const weak = pickWeakQuestion(before, metas, `${sub}#${today}`);
      if (weak) return weak;
    }
  }
  const questionId = pickPoolQuestion(pool, today);
  return questionId ? { questionId, reason: "daily", subCategory: null } : null;
}

/**
 * その問題を今日すでに解いたかどうか（いちばん新しい今日の記録の正誤）。
 * 画面で「今日はもう解きました（正解）」と出すのに使う。
 *
 * @param history その人の解答の記録
 * @param questionId 今日のおすすめ問題
 * @param today 日本の今日の日付
 * @returns 今日解いていれば { correct }、解いていなければ null
 */
export function todayResultOf(
  history: readonly HistoryRow[],
  questionId: string,
  today: string,
): { correct: boolean } | null {
  const todays = history.filter((r) => r.questionId === questionId && jstDate(new Date(r.answeredAt)) === today);
  const latest = latestByQuestion(todays).get(questionId);
  return latest ? { correct: latest.correct } : null;
}

/**
 * ゲストの採点（submitDailyQuestion）で受け付ける問題ID。
 * 今日の範囲の問題に加えて、昨日の問題も受け付けます。日本の 0 時をまたいで解いた人
 * （23時59分に開いて、0時を過ぎてから解答した人）の解答を断らないためです。
 *
 * @param pool 範囲の問題IDの一覧
 * @param today 日本の今日の日付
 * @param yesterday 日本の昨日の日付
 * @returns 採点してよい問題IDの集合
 */
export function acceptedPoolQuestionIds(pool: readonly string[], today: string, yesterday: string): Set<string> {
  return new Set([pickPoolQuestion(pool, today), pickPoolQuestion(pool, yesterday)].filter((id) => id !== null));
}

/** ゲストの採点（submitDailyQuestion）で、今日（と昨日）のおすすめ問題でない問題を断るときのメッセージ */
export const DAILY_NOT_ACCEPTED_MESSAGE =
  "この問題は今日のおすすめ問題ではないため、採点できません。ページを読み込み直してください。";

/** getDailyQuestion が返すもの（画面との約束） */
export type DailyQuestionResponse = {
  /** 日本の今日の日付 "YYYY-MM-DD" */
  date: string;
  reason: DailyReason;
  /** 苦手分野から選んだときの分野。範囲から選んだときは null */
  subCategory: SubCategory | null;
  /** 問題の本文（正解・解説は含まない） */
  question: QuestionBody;
  /** ログインしていて、今日すでにこの問題を解いていれば、いちばん新しい正誤。それ以外は null */
  todayResult: { correct: boolean } | null;
};
