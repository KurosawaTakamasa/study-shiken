/*
  ================================================================
  1問ずつのモード：どの問題を、どの順に出すか（出し方）
  ================================================================
  AWS AI の1問ずつ（packages/aif-core/src/single.ts）と同じ4つの出し方を、ログインのないアプリ（情報Ⅰ・生物）でも使えるようにしたものです。
  AWS AI は解答の記録を DB から読みますが、ここでは端末の中（localStorage）の記録（record.ts）から決めます。

    おすすめ順       … まだ解いていない問題 → 最後に間違えた問題 → 最後に正解した問題（古く解いたものから）
    ランダム         … 範囲の問題を、でたらめな順に（解いたかどうかに関係なく）
    未解答だけ       … まだ1回も解いていない問題だけ
    間違えた問題だけ … 最後に解いたときに間違えた問題だけ（後で正解すると外れる）

  同じグループの中は、問題の ID の順にします（毎回同じ順になり、テストで確かめやすいため）。

  ■ 未解答の問題の順番（2026-12-06 開発者の依頼）
    出し方が「おすすめ順」か「未解答だけ」のときは、未解答の問題を「順番どおり（ID の順）」か「ランダム」かを選べます。
    ランダムにしても、でたらめにするのは未解答の問題のまとまりの中だけです。
    おすすめ順の「→ 間違えた → 正解した」の部分は、今までどおりの順にします（復習の順番を崩さないため）。
    ほかの出し方（ランダム・間違えただけ）では、未解答の問題を順に並べる場面がないので、この選択は使いません。

  ■ 範囲（グループ）
    範囲の区切りは試験ごとに違います（情報Ⅰは指導要領の分野 (1)〜(4)、生物は分野＝授業資料の章 1〜6）。
    そこで、問題ごとの「グループ」（group）を数でも文字でも受け取れるようにしています（ジェネリクス。下の <G>）。
    ジェネリクス ＝ 型を「あとで決める引数」にする書き方。pickSingle<number> なら、グループは数として扱われます。

  ブラウザにも DB にも触れない純粋な関数なので、orders.test.ts で単体テストしています。
*/

import { lastResults, type SingleAttempt } from "./record";

/** 1回のサーバーアクションで受け取る問題の数（一度に全部を受け取ると、最初の表示が遅くなるため） */
export const SINGLE_BATCH = 10;

/** 出し方（画面の選択肢と、URL の ?order= の値。AWS AI と同じ id と名前） */
export const SINGLE_ORDERS = [
  { id: "recommended", label: "おすすめ順（未解答 → 間違えた → 正解した）" },
  { id: "random", label: "ランダム" },
  { id: "unanswered", label: "未解答の問題だけ" },
  { id: "wrong", label: "間違えた問題だけ" },
] as const;

/** 出し方の型（"recommended" | "random" | "unanswered" | "wrong"） */
export type SingleOrder = (typeof SINGLE_ORDERS)[number]["id"];

/** 出し方ごとの、選ぶときの説明（はじめの画面のラジオボタンの下に出す。AWS AI と同じ文） */
export const ORDER_NOTES: Record<SingleOrder, string> = {
  recommended: "まだ解いていない問題、前に間違えた問題、前に正解した問題の順に出ます。",
  random: "解いたかどうかに関係なく、範囲の問題からでたらめな順に出ます。",
  unanswered: "まだ1回も解いていない問題だけを出します。",
  wrong: "最後に解いたときに間違えた問題だけを出します。復習に向いています。",
};

/**
 * URL の ?order= などから届いた出し方を確かめる。
 * URL はだれでも書き換えられるので、知っている値だけを受け付けます。
 *
 * @param raw 届いた値（なければ null や undefined）
 * @returns 出し方。知らない値・なしのときは "recommended"（おすすめ順）
 */
export function parseOrder(raw: unknown): SingleOrder {
  return SINGLE_ORDERS.some((o) => o.id === raw) ? (raw as SingleOrder) : "recommended";
}

/**
 * その出し方で「未解答の問題の順番」を選べるか（画面に選択を出すか・値を使うか）。
 * 未解答の問題を並べるのは、おすすめ順（先頭が未解答）と未解答だけの2つだけなので、この2つで true。
 *
 * @param order 出し方
 * @returns 選べるなら true
 */
export function canShuffleUnanswered(order: SingleOrder): boolean {
  return order === "recommended" || order === "unanswered";
}

/**
 * URL の ?shuffle= から、未解答の問題をランダムにするかを読む（2026-12-06）。
 * URL はだれでも書き換えられるので、決めた値 "1" のときだけランダムにし、ほかの値・なしは「順番どおり」（今までの動き）にします。
 *
 * @param raw 届いた値（なければ null）
 * @returns ランダムにするなら true
 */
export function parseShuffle(raw: string | null | undefined): boolean {
  return raw === "1";
}

/**
 * 出し方の名前（画面に出す文字）。
 *
 * @param order 出し方
 * @param shuffle 未解答の問題をランダムにしたか（2026-12-06。選べる出し方でランダムなら、名前のうしろに「・未解答の問題はランダム」を足す）
 */
export function orderLabel(order: SingleOrder, shuffle = false): string {
  const label = SINGLE_ORDERS.find((o) => o.id === order)?.label ?? order;
  return shuffle && canShuffleUnanswered(order) ? `${label}・未解答の問題はランダム` : label;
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

/** 範囲の問題の数の内訳（はじめの画面と、解いている画面の上に出す） */
export type SingleCounts = { total: number; unanswered: number; wrong: number; correct: number };

/**
 * 問題のグループが、選んだ範囲に入っているか。
 *
 * @param g 問題のグループ
 * @param group 選んだ範囲（null ＝ すべて、1つの値、または値の配列）
 * @returns 範囲に入っていれば true
 */
export function inGroups<G extends string | number>(g: G, group: G | readonly G[] | null): boolean {
  if (group === null) return true;
  // Array.isArray ＝ 配列かどうかを調べる。配列なら「どれかと同じか」、1つの値なら「同じか」を見る
  return Array.isArray(group) ? group.includes(g) : g === group;
}

/**
 * 1問ずつのモードで出す問題の ID を、出す順にすべて選ぶ。
 * 「開始する」を押したときに1回だけ呼び、その並びの順に出します（解いている途中で並びを変えない。
 * 前の問題で間違えた問題が、すぐまた出てくることがないように）。
 *
 * @param pool 出してよい問題（ID とグループ）。サーバーが reviewed・published だけを選んで渡したもの
 * @param attempts この端末の記録
 * @param group 範囲（グループ）。null ならすべて。
 *   配列を渡すと、その中のどれかのグループの問題を出す（2026-12-01。分野をチェックの枠で複数選べるようにした。
 *   参考：過去問道場の「分野を指定して出題」）。空の配列は「1つも選んでいない」なので、問題は0問になる
 * @param order 出し方
 * @param shuffleUnanswered 未解答の問題を、でたらめな順にするか（2026-12-06。おすすめ順・未解答だけのときだけ効く。
 *   ほかの出し方では、渡されても使わない）
 * @param random ランダムのときに使う、0 以上 1 未満の数を返す関数（テストでは決まった数を返す関数を渡す）
 * @returns 出す問題の ID の並びと、範囲の問題の数の内訳（内訳は、どの出し方でも範囲全体のもの）
 */
export function pickSingle<G extends string | number>(
  pool: readonly { id: string; group: G }[],
  attempts: readonly SingleAttempt[],
  group: G | readonly G[] | null,
  order: SingleOrder = "recommended",
  shuffleUnanswered = false,
  random: () => number = Math.random,
): { ids: string[]; counts: SingleCounts } {
  const last = lastResults(attempts);
  const inScope = pool
    .filter((q) => inGroups(q.group, group))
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
    .sort((a, b) => Date.parse(last.get(a)!.at) - Date.parse(last.get(b)!.at) || a.localeCompare(b));
  const ids =
    order === "random"
      ? shuffle(inScope, random)
      : order === "unanswered"
        ? unanswered
        : order === "wrong"
          ? wrong
          : [...unanswered, ...wrong, ...correct];
  return { ids, counts: { total: inScope.length, unanswered: unanswered.length, wrong: wrong.length, correct: correct.length } };
}
