/*
  ================================================================
  1問ずつのモードの画面で使う、小さな純粋な関数と型（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI では packages/aif-core/src/single.ts にあるもの（parseOrderQuery・SingleLogItem）を、CLF・SAA 用に置いたものです。
  packages/cert-core は API（サーバー）と共有するロジックなので、画面だけで使うこの2つは、画面の部品のパッケージ（cert-ui）に置きました。
  画面にも DB にも触れない純粋な関数なので、single-ui.test.ts で単体テストしています。
*/

import type { DomainId } from "@study-shiken/cert-core/exam-spec";
import { SINGLE_ORDERS, type SingleOrder } from "@study-shiken/cert-core/single";

/** この回（1問ずつを開始してから終了するまで）に解いた1問の記録（画面の状態にだけ持つ。DB の記録は API が残す） */
export type SingleLogItem = { id: string; domain: DomainId; topic: string; correct: boolean; answer: string[] };

/**
 * URL のクエリ（?order=wrong など）から、最初に選んでおく出し方を読む。
 * マイページの「1問ずつの記録」のボタン（「間違えた問題を解き直す」など）から来たときに使う。
 * 知らない値・ないときは「おすすめ順」にする（クエリはだれでも書き換えられるので、知っている値だけを使う）。
 *
 * @param search URL のクエリの文字列（"order=wrong" や "?order=wrong"）
 * @returns 出し方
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
 * URL のクエリ（"?applied=1"）から、応用問題だけにするかを読む（2026-12-09）。
 * 分野別の練習の一覧の「応用問題」の欄から「1問ずつ解く」で来たときに、はじめから選んでおくために使います。
 * クエリはだれでも書き換えられるので、決めた値 "1" のときだけ true にします
 * （選んでおくだけで、どの問題を返すかは、サーバーが parseAppliedOnly で確かめてから決める）。
 *
 * @param search URL のクエリの文字列
 * @returns 応用問題だけにするなら true
 */
export function parseAppliedQuery(search: string): boolean {
  return new URLSearchParams(search).get("applied") === "1";
}
