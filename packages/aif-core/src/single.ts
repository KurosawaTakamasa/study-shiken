/*
  ================================================================
  1問ずつのモード（AWS AI プラクティショナー）：どの問題から出すか
  ================================================================
  ログインした人が、1問ずつ解いて、すぐに正解・解説を見るモードです（2026-11-29 開発者の依頼）。
  基本情報の1問ずつのモード（apps/fe/shared/single-mode.ts）と同じ考え方で、出す順番を決めます。
    1. まだ解いたことのない問題
    2. 最後に解いたときに間違えた問題
    3. 最後に解いたときに正解した問題（古く解いたものから）
  同じグループの中は、問題の ID の順にします（毎回同じ順になり、テストで確かめやすいため）。

  ■ 出し方を選べるようにした（2026-11-29 開発者の依頼）
    上の順番は「おすすめ順」です。ほかに、次の出し方も選べます（SingleOrder）。
      ランダム       … 範囲の問題から、でたらめな順に選ぶ（解いたかどうかに関係なく）
      未解答だけ     … まだ解いたことのない問題だけ
      間違えた問題だけ … 最後に解いたときに間違えた問題だけ
  「最後に解いたとき」は、模擬試験・練習・1問ずつのどこで解いた記録も使います（AifAnswerHistory）。

  ■ 未解答の問題の順番（2026-12-06 開発者の依頼）
    おすすめ順・未解答だけでは、未解答の問題を「順番どおり（ID の順。既定）」か「ランダム」かを選べます。
    ランダムにしても、でたらめにするのは未解答の問題のまとまりの中だけで、おすすめ順の「→ 間違えた → 正解した」は今のままです。
    問題は10問ずつ受け取るので、ランダムの並びは受け取るたびに、残っている未解答の問題から選び直します
    （解いた問題は未解答から外れるので、同じ問題が2回出ることはない）。

  DB に触れない純粋な関数なので、single.test.ts で単体テストしています。
*/

import { parseDomain } from "./domains";
import type { DomainId } from "./types";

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
 * 画面から届いた出し方を確かめる。
 *
 * 画面から届く値は、だれでも書き換えられるので、知っている値だけを受け付けます。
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
 * URL のクエリ（"?order=wrong" など）から、1問ずつのモードで最初に選んでおく出し方を読む（2026-11-30）。
 *
 * マイページの「1問ずつの記録」のボタン（「間違えた問題を解き直す」→ /single?order=wrong、
 * 「まだ解いていない問題を解く」→ /single?order=unanswered）から開いたときに使います。
 * クエリはだれでも書き換えられる文字なので、知らない値は使わずに「おすすめ順」にします
 * （選んでおくだけで、どの問題を返すかは、これまでどおりサーバー（getAifSingle）が決める）。
 *
 * @param search location.search の文字（"?" から始まる。空でもよい）
 * @returns 出し方（知らない値・指定なしなら "recommended"）
 */
export function parseOrderQuery(search: string): SingleOrder {
  // URLSearchParams ＝ ブラウザにも Node.js にもある、クエリを読むための道具
  const raw = new URLSearchParams(search).get("order");
  return SINGLE_ORDERS.find((o) => o.id === raw)?.id ?? "recommended";
}

/**
 * URL のクエリ（"?order=unanswered&shuffle=1" など）から、未解答の問題をランダムにするかを読む（2026-12-06）。
 * クエリはだれでも書き換えられるので、決めた値 "1" のときだけランダムにし、ほかの値・なしは「順番どおり」にします。
 * （選んでおくだけで、どの問題を返すかは、サーバーが parseShuffle で確かめてから決める）
 *
 * @param search URL のクエリの文字列
 * @returns ランダムにするなら true
 */
export function parseShuffleQuery(search: string): boolean {
  return new URLSearchParams(search).get("shuffle") === "1";
}

/**
 * 並びを、でたらめな順に並べかえた新しい並びを返す（フィッシャー–イェーツのシャッフル）。
 *
 * 後ろから1つずつ、「まだ決まっていない部分のどれか」と入れかえていく方法で、どの並びも同じ確率で出ます。
 * （sort に random を渡す書き方は、並びにかたよりが出るので使いません。）
 *
 * @param list 元の並び（書き換えない）
 * @param random 0 以上 1 未満の数を返す関数（ふつうは Math.random。テストでは決まった数を返す関数を渡す）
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
 * 解答の記録（集計に使う項目だけ）。
 * mode（"mock"・"practice"・"single"）は、マイページの「1問ずつの記録」（my-stats.ts の summarizeSingleStats。2026-11-30）で使う。
 * 出す順番の計算（pickSingle）では使わない（どのモードで解いた記録も「最後に解いたとき」として扱うため）。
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

/**
 * 画面から届いた「分野の一覧」を確かめる（2026-12-01 UI の見直し。分野をチェックでいくつでも選べるようにした）。
 *
 * 画面から届く値は、だれでも書き換えられるので、次のどれかなら断ります（null を返し、Lambda はエラーにする）。
 *   - 一覧（配列）でない
 *   - 空の一覧（何も選んでいない。画面でも開始できないようにしている。空を「すべて」と読みかえると、
 *     画面の不具合で「何も選んでいないのに全部が出る」ことに気づけないため）
 *   - 分野の数（5）より長い一覧（大きな値を送られても、処理を重くしないため）
 *   - 1〜5 以外の値が1つでも入っている
 *
 * @param raw 届いた値
 * @returns 分野の番号の一覧（同じ番号は1つにまとめ、小さい順）。正しくなければ null
 */
export function parseDomainList(raw: unknown): DomainId[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 5) return null;
  const ids: DomainId[] = [];
  for (const v of raw) {
    // 数（number）だけを受け付ける（"1" のような文字は、GraphQL の型で先に断られるが、念のためここでも断る）
    const id = typeof v === "number" ? parseDomain(v) : null;
    if (id === null) return null;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.sort((a, b) => a - b);
}

/**
 * 分野ごとの問題の数を数える（2026-12-01。画面のチェックの枠の「分野1 12問」のような表示に使う）。
 * 数えるのは問題文側の分野だけで、正解・解説には触れません（CLAUDE.md のルール1）。
 *
 * @param pool 出してよい問題（ID と分野）
 * @returns 分野の番号 → 問題の数（1問もない分野は 0）
 */
export function countByDomain(pool: readonly { domain: DomainId }[]): Record<DomainId, number> {
  const counts: Record<DomainId, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const q of pool) counts[q.domain] = (counts[q.domain] ?? 0) + 1;
  return counts;
}

/** 1問ずつのモードの問題の数の内訳（画面に出す） */
export type SingleCounts = { total: number; unanswered: number; wrong: number; correct: number };

/**
 * 1問ずつのモードで出す問題の ID を、出す順に選ぶ。
 *
 * @param pool 出してよい問題（ID と分野）
 * @param history 本人の解答の記録
 * @param domain 分野で絞るなら分野の番号か、その一覧（2026-12-01。一覧のどれかに入る問題。空の一覧なら0問）。null ならすべての分野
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
  domain: DomainId | readonly DomainId[] | null,
  limit: number = SINGLE_BATCH,
  order: SingleOrder = "recommended",
  shuffleUnanswered = false,
  random: () => number = Math.random,
): { ids: string[]; counts: SingleCounts } {
  const last = lastResults(history);
  // 1つの番号も一覧にそろえてから絞る（Array.isArray ＝ 一覧（配列）かどうかを調べる）
  const domains: readonly DomainId[] | null = domain === null ? null : Array.isArray(domain) ? domain : [domain as DomainId];
  const inScope = pool.filter((q) => domains === null || domains.includes(q.domain)).map((q) => q.id).sort();
  const unansweredById = inScope.filter((id) => !last.has(id));
  // 未解答の問題のまとまりの中だけを、でたらめな順にする（選べる出し方で、ランダムを選んだときだけ）
  const unanswered =
    shuffleUnanswered && canShuffleUnanswered(order) ? shuffle(unansweredById, random) : unansweredById;
  const wrong = inScope.filter((id) => last.get(id)?.correct === false);
  // 正解した問題は、古く解いたものから（しばらく解いていない問題を先に復習する）
  const correct = inScope
    .filter((id) => last.get(id)?.correct === true)
    .sort((a, b) => last.get(a)!.answeredAt.localeCompare(last.get(b)!.answeredAt) || a.localeCompare(b));
  // 出し方ごとの並び（内訳の数は、どの出し方でも範囲全体のものを返す）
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

/** 1問ずつのモードで、この回（開始してから終了するまで）に解いた1問の記録 */
export type SingleLogItem = { id: string; domain: DomainId; topic: string; correct: boolean; answer: string[] };

/**
 * この回に解いた問題の数・正解の数・正答率をまとめる（「終了する」を押したときの結果の画面で使う。2026-11-29）。
 *
 * @param log この回に解いた問題の記録（解いた順）
 * @returns 解いた数・正解の数・正答率（0〜100 の整数。1問も解いていなければ null）
 */
export function summarizeSingle(log: readonly Pick<SingleLogItem, "correct">[]): {
  answered: number;
  correct: number;
  rate: number | null;
} {
  const correct = log.filter((x) => x.correct).length;
  return { answered: log.length, correct, rate: log.length === 0 ? null : Math.round((correct / log.length) * 100) };
}
