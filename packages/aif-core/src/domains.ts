/*
  ================================================================
  試験の分野と配点（AWS 認定 AI プラクティショナー AIF-C01）
  ================================================================
  配点は AWS の公式の試験ガイドで確かめたもの（2026-11-28。docs/spec/10-multi-exam.md 3-1）。
  分野の日本語名は、問題のストックで使っていた名前の仮置きです。公式の日本語の試験ガイドで確かめてから決める（要確認）。
*/

import type { DomainId } from "./types";

/** 分野1つ分の情報 */
export type Domain = {
  id: DomainId;
  name: string; //   画面に出す名前
  weight: number; // 採点される問題に占める割合（%）
};

/** 5つの分野（番号の順） */
export const DOMAINS: readonly Domain[] = [
  { id: 1, name: "AIとMLの基礎", weight: 20 },
  { id: 2, name: "生成AIの基礎", weight: 24 },
  { id: 3, name: "基盤モデルの応用", weight: 28 },
  { id: 4, name: "責任あるAIのガイドライン", weight: 14 },
  { id: 5, name: "AIソリューションのセキュリティ・コンプライアンス・ガバナンス", weight: 14 },
];

/**
 * 分野の番号から名前を返す。
 *
 * @param id 分野の番号
 * @returns 分野の名前（知らない番号なら「分野◯」）
 */
export function domainName(id: number): string {
  return DOMAINS.find((d) => d.id === id)?.name ?? `分野${id}`;
}

/**
 * 文字列などから分野の番号を読む（URL や画面から届いた値は信用せず、ここで確かめる）。
 *
 * @param value 届いた値
 * @returns 1〜5 なら分野の番号、それ以外は null
 */
export function parseDomain(value: unknown): DomainId | null {
  const n = Number(value);
  return DOMAINS.some((d) => d.id === n) ? (n as DomainId) : null;
}
