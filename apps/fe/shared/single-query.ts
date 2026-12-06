/*
  ================================================================
  1問ずつモード（/single）の URL の「?」のうしろ（クエリ）を作る・読む
  ================================================================
  2026-11-27 の使いやすさの改善 C で作りました。
  マイページの「次にやること」から、1問ずつモードを「最初からその状態で」開けるようにするためです。

    /single?tab=retry      … 「間違えた問題を解き直す」のタブを開く
    /single?sub=array      … 「分野・難易度を選ぶ」のタブで、細かい分野「配列」（と、その分野）を選んだ状態にする
    /single?order=wrong    … 「分野・難易度を選ぶ」のタブで、出し方「前回間違えた問題だけ」を選んだ状態にする（2026-11-30）
    /single?order=unanswered … 同じく、出し方「未解答の問題だけ」を選んだ状態にする（2026-11-30）
      マイページの「1問ずつの記録」のボタン（「間違えた問題を解き直す」「まだ解いていない問題を解く」）から使う。
      出し方の値は shared/single-mode.ts の SINGLE_ORDERS（recommended・random・unanswered・wrong）。sub と一緒に指定してもよい
    /single?order=unanswered&shuffle=1 … 出し方に加えて「未解答の問題の順番：ランダム」を選んだ状態にする（2026-12-06）。
      shuffle は "1" のときだけランダム。ほかの値・なしは「順番どおり」。出し方がおすすめ順・未解答だけでないときは使わない

  以前は /single を開くと、毎回「分野・難易度を選ぶ」のタブで、分野は「すべて」でした。
  そのため、マイページで苦手な分野が分かっても、1問ずつモードで選び直す手間がありました。

  クエリは、だれでも自由に書き換えられる文字です。知らない値（?sub=xxx など）は使わずに無視し、
  いつもの初めの状態にします。ここで選ぶのは「最初に選んでおく条件」だけで、
  どの問題を返すか・ログインしているかは、これまでどおりサーバー（Lambda）が決めます。

  画面にもサーバーにも関係しない「純粋な関数」なので、shared/ に置いて単体テストで確かめます。
*/

import { SINGLE_ORDERS, type SingleOrder } from "./single-mode";
import { SUB_CATEGORIES_BY_CATEGORY, type Category, type SubCategory } from "./types/question";

/** 1問ずつモードの最初の状態 */
export type SingleStart = {
  tab: "filter" | "retry"; // filter ＝ 分野・難易度を選ぶ、retry ＝ 間違えた問題を解き直す
  category: Category | null; // 選んでおく分野（null は「すべて」）
  subCategory: SubCategory | null; // 選んでおく細かい分野（null は「すべて」）
  order: SingleOrder; // 選んでおく出し方（ふつうは "recommended" ＝ おすすめ順。2026-11-30）
  shuffle: boolean; // 未解答の問題をランダムにするか（ふつうは false ＝ 順番どおり。2026-12-06）
};

/**
 * 細かい分野から、それが入っている分野を探す（"array" → "algorithm"）。
 *
 * @param sub 細かい分野（かもしれない文字）
 * @returns 分野。知らない細かい分野なら null
 */
function categoryOf(sub: string): Category | null {
  // Object.entries ＝ { キー: 値 } を [キー, 値] の組の一覧にする
  for (const [category, subs] of Object.entries(SUB_CATEGORIES_BY_CATEGORY)) {
    if ((subs as readonly string[]).includes(sub)) return category as Category;
  }
  return null;
}

/**
 * URL のクエリ（"?tab=retry" など）から、1問ずつモードの最初の状態を読む。
 *
 * @param search location.search の文字（"?" から始まる。空でもよい）
 * @returns 最初の状態。知らない値は無視する
 */
export function parseSingleQuery(search: string): SingleStart {
  // URLSearchParams ＝ ブラウザにも Node.js にもある、クエリを読むための道具
  const params = new URLSearchParams(search);
  if (params.get("tab") === "retry") return { tab: "retry", category: null, subCategory: null, order: "recommended", shuffle: false };

  // 出し方は、知っている値（SINGLE_ORDERS の id）のときだけ使う。知らない値・指定なしは、おすすめ順
  const rawOrder = params.get("order");
  const order: SingleOrder = SINGLE_ORDERS.find((o) => o.id === rawOrder)?.id ?? "recommended";
  // 未解答の問題の順番は、"1" のときだけランダム（2026-12-06）。知らない値・指定なしは、順番どおり
  const shuffle = params.get("shuffle") === "1";

  const sub = params.get("sub");
  const category = sub ? categoryOf(sub) : null;
  if (sub && category) return { tab: "filter", category, subCategory: sub as SubCategory, order, shuffle };

  return { tab: "filter", category: null, subCategory: null, order, shuffle };
}

/**
 * 1問ずつモードを、決めた状態で開くための URL を作る（parseSingleQuery の逆）。
 *
 * @param start "retry"（間違えた問題の解き直し）か、細かい分野か、出し方（2026-11-30）
 * @returns 例："/single?tab=retry"、"/single?sub=array"、"/single?order=wrong"
 */
export function singleHref(start: { tab: "retry" } | { sub: SubCategory } | { order: SingleOrder }): string {
  if ("tab" in start) return "/single?tab=retry";
  if ("order" in start) return `/single?order=${encodeURIComponent(start.order)}`;
  return `/single?sub=${encodeURIComponent(start.sub)}`;
}
