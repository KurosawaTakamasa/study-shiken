/*
  ================================================================
  1問ずつのモード（AWS 認定 CLF・SAA で共通）：どの問題から出すか
  ================================================================
  ログインした人が、1問ずつ解いて、すぐに正解・解説を見るモードです（docs/spec/13-aws-clf-saa.md 3-2）。
  AWS AI（packages/aif-core/src/single.ts）と同じ決まりで、分野の一覧だけを試験の設定から受け取ります。

  ■ 出し方（SingleOrder）
    おすすめ順     … 1. まだ解いたことのない問題 → 2. 最後に間違えた問題 → 3. 最後に正解した問題（古く解いたものから）
    ランダム       … 範囲の問題から、でたらめな順に
    未解答だけ     … まだ解いたことのない問題だけ
    間違えた問題だけ … 最後に解いたときに間違えた問題だけ
  同じグループの中は、問題の ID の順にします（毎回同じ順になり、テストで確かめやすいため）。
  「最後に解いたとき」は、模擬試験・練習・1問ずつのどこで解いた記録も使います。

  ■ 未解答の問題の順番（2026-12-06 開発者の依頼）
    おすすめ順・未解答だけでは、未解答の問題を「順番どおり（ID の順。既定）」か「ランダム」かを選べます。
    ランダムにしても、でたらめにするのは未解答の問題のまとまりの中だけで、おすすめ順の「→ 間違えた → 正解した」は今のままです。
    問題は10問ずつ受け取るので、ランダムの並びは受け取るたびに、残っている未解答の問題から選び直します
    （解いた問題は未解答から外れるので、同じ問題が2回出ることはない）。

  ■ 応用問題だけ（2026-12-09 開発者の依頼「1問ずつ解くモードで応用だけも選べるようにして」）
    応用問題（本番レベルの長文の事例問題。docs/spec/16-aws-aib.md 6章）がある試験では、範囲を「応用問題だけ」に絞れます。
    絞るのは「どの問題を範囲にするか」だけで、出し方（おすすめ順など）は今のまま使えます。
    API は、届いた値を parseAppliedOnly で確かめ、範囲の問題を先に応用問題だけにしてから pickSingle に渡します。

  DB に触れない純粋な関数なので、single.test.ts で単体テストしています。
*/

import { parseDomain, type DomainId, type ExamSpec } from "./exam-spec";
import { shuffle } from "./exam-plan";

/** 1問ずつのモードで、一度に返す問題の数 */
export const SINGLE_BATCH = 10;

/** 出し方（画面の選択肢と、Lambda が受け取る値） */
export const SINGLE_ORDERS = [
  { id: "recommended", label: "おすすめ順（未解答 → 間違えた → 正解した）" },
  { id: "random", label: "ランダム" },
  { id: "unanswered", label: "未解答の問題だけ" },
  { id: "wrong", label: "間違えた問題だけ" },
] as const;

/** 出し方の型（"recommended" | "random" | "unanswered" | "wrong"） */
export type SingleOrder = (typeof SINGLE_ORDERS)[number]["id"];

/**
 * 画面から届いた出し方を確かめる（届く値はだれでも書き換えられるので、知っている値だけを受け付ける）。
 *
 * @param raw 届いた値（省略なら null や undefined）
 * @returns 出し方。省略なら "recommended"。知らない値なら null（Lambda はエラーにする）
 */
export function parseOrder(raw: unknown): SingleOrder | null {
  if (raw === null || raw === undefined || raw === "") return "recommended";
  return SINGLE_ORDERS.some((o) => o.id === raw) ? (raw as SingleOrder) : null;
}

/**
 * その出し方で「未解答の問題の順番」（順番どおり／ランダム）を選べるか（2026-12-06）。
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
 * @param raw 届いた値（省略なら null や undefined）
 * @returns ランダムにするなら true。省略なら false（順番どおり＝今までの動き）。それ以外の値なら null（API はエラーにする）
 */
export function parseShuffle(raw: unknown): boolean | null {
  if (raw === null || raw === undefined) return false;
  return typeof raw === "boolean" ? raw : null;
}

/**
 * 画面から届いた「応用問題だけにするか」を確かめる（2026-12-09）。
 * 画面から届く値は書き換えられるので、true・false（と省略）だけを受け付けます。
 * 応用問題のない試験（設定に applied がない試験）に true が届いたら断ります
 * （そのまま通すと、範囲の問題が 0問になり、画面の不具合に気づけないため）。
 *
 * @param spec 試験の設定
 * @param raw 届いた値（省略なら null や undefined）
 * @returns 応用問題だけにするなら true。省略なら false（すべての問題＝今までの動き）。正しくなければ null（API はエラーにする）
 */
export function parseAppliedOnly(spec: ExamSpec, raw: unknown): boolean | null {
  if (raw === null || raw === undefined) return false;
  if (typeof raw !== "boolean") return null;
  return raw && !spec.applied ? null : raw;
}

/**
 * 画面から届いた「分野の一覧」を確かめる。
 *
 * 次のどれかなら断ります（null を返し、Lambda はエラーにする）。
 *   - 一覧（配列）でない・空の一覧（空を「すべて」と読みかえると、画面の不具合に気づけないため。AWS AI と同じ）
 *   - 試験の分野の数より長い一覧（大きな値を送られても、処理を重くしないため）
 *   - その試験にない分野の番号が1つでも入っている
 *
 * @param spec 試験の設定
 * @param raw 届いた値
 * @returns 分野の番号の一覧（同じ番号は1つにまとめ、小さい順）。正しくなければ null
 */
export function parseDomainList(spec: ExamSpec, raw: unknown): DomainId[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > spec.domains.length) return null;
  const ids: DomainId[] = [];
  for (const v of raw) {
    // 数（number）だけを受け付ける（"1" のような文字は、GraphQL の型で先に断られるが、念のためここでも断る）
    const id = typeof v === "number" ? parseDomain(spec, v) : null;
    if (id === null) return null;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.sort((a, b) => a - b);
}

/**
 * 分野ごとの問題の数を数える（画面のチェックの枠の「分野1 12問」のような表示に使う）。
 * 数えるのは問題文側の分野だけで、正解・解説には触れません（CLAUDE.md のルール1）。
 *
 * @param spec 試験の設定
 * @param pool 出してよい問題（分野）
 * @returns 分野の番号 → 問題の数（1問もない分野は 0）
 */
export function countByDomain(spec: ExamSpec, pool: readonly { domain: DomainId }[]): Record<DomainId, number> {
  const counts: Record<DomainId, number> = Object.fromEntries(spec.domains.map((d) => [d.id, 0]));
  for (const q of pool) if (q.domain in counts) counts[q.domain] += 1;
  return counts;
}

/**
 * 解答の記録（集計に使う項目だけ）。
 * mode（"mock"・"practice"・"single"）は、マイページの「1問ずつの記録」（my-stats.ts）で使う。
 */
export type HistoryRow = { questionId: string; correct: boolean; answeredAt: string; mode?: string | null };

/** 問題ごとの「最後に解いたとき」の記録 */
export type LastResult = { correct: boolean; answeredAt: string };

/**
 * 解答の記録から、問題ごとに「最後に解いたとき」の記録を取り出す。
 *
 * @param history 本人の解答の記録（並び順は問わない）
 * @returns 問題の ID → 最後の記録
 */
export function lastResults(history: readonly HistoryRow[]): Map<string, LastResult> {
  const map = new Map<string, LastResult>();
  for (const h of history) {
    const cur = map.get(h.questionId);
    if (!cur || h.answeredAt > cur.answeredAt) map.set(h.questionId, { correct: h.correct, answeredAt: h.answeredAt });
  }
  return map;
}

/** 1問ずつのモードの問題の数の内訳（画面に出す） */
export type SingleCounts = { total: number; unanswered: number; wrong: number; correct: number };

/**
 * 1問ずつのモードで出す問題の ID を、出す順に選ぶ。
 *
 * @param pool 出してよい問題（ID と分野）
 * @param history 本人の解答の記録
 * @param domains 分野で絞るなら分野の番号の一覧（parseDomainList で確かめたもの）。null ならすべての分野
 * @param limit 返す数（ふつうは SINGLE_BATCH）
 * @param order 出し方（省略ならおすすめ順）
 * @param shuffleUnanswered 未解答の問題を、でたらめな順にするか（2026-12-06。おすすめ順・未解答だけのときだけ効く。
 *   ほかの出し方では、渡されても使わない）
 * @param random ランダムのときに使う、0 以上 1 未満の数を返す関数（テストでは決まった数を返す関数を渡す）
 * @returns 出す問題の ID の並びと、絞り込んだ範囲の問題の数の内訳
 */
export function pickSingle(
  pool: readonly { id: string; domain: DomainId }[],
  history: readonly HistoryRow[],
  domains: readonly DomainId[] | null,
  limit: number = SINGLE_BATCH,
  order: SingleOrder = "recommended",
  shuffleUnanswered = false,
  random: () => number = Math.random,
): { ids: string[]; counts: SingleCounts } {
  const last = lastResults(history);
  const inScope = pool
    .filter((q) => domains === null || domains.includes(q.domain))
    .map((q) => q.id)
    .sort();
  const unansweredById = inScope.filter((id) => !last.has(id));
  // 未解答の問題のまとまりの中だけを、でたらめな順にする（選べる出し方で、ランダムを選んだときだけ）
  const unanswered =
    shuffleUnanswered && canShuffleUnanswered(order) ? shuffle(unansweredById, random) : unansweredById;
  const wrong = inScope.filter((id) => last.get(id)?.correct === false);
  // 正解した問題は、古く解いたものから（しばらく解いていない問題を先に復習する）
  const correct = inScope
    .filter((id) => last.get(id)?.correct === true)
    .sort((a, b) => last.get(a)!.answeredAt.localeCompare(last.get(b)!.answeredAt) || a.localeCompare(b));
  const ordered =
    order === "random"
      ? shuffle(inScope, random)
      : order === "unanswered"
        ? unanswered
        : order === "wrong"
          ? wrong
          : [...unanswered, ...wrong, ...correct];
  return {
    ids: ordered.slice(0, limit),
    counts: { total: inScope.length, unanswered: unanswered.length, wrong: wrong.length, correct: correct.length },
  };
}

/**
 * この回（1問ずつを開始してから終了するまで）に解いた問題の数・正解の数・正答率をまとめる。
 *
 * @param log この回に解いた問題の正誤（解いた順）
 * @returns 解いた数・正解の数・正答率（0〜100 の整数。1問も解いていなければ null）
 */
export function summarizeSingle(log: readonly { correct: boolean }[]): { answered: number; correct: number; rate: number | null } {
  const correct = log.filter((x) => x.correct).length;
  return { answered: log.length, correct, rate: log.length === 0 ? null : Math.round((correct / log.length) * 100) };
}
