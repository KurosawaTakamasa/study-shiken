/*
  ================================================================
  1問ずつの範囲（分野）の道具（呼び名・URL の読み取り。2026-12-01 に single-record.ts から分けた）
  ================================================================
  フック（React の use〜。ブラウザでだけ動く）を読み込まない「純粋な」関数だけを置くファイルです。
  純粋な関数 ＝ 同じ値を渡せば、いつも同じ結果を返し、ほかに何も変えない関数。
  サーバーの部品（トップのページ）と、ブラウザで動く部品（1問ずつの画面・記録のページ）の両方から読み込めるように、
  端末の記録を読むフックのある single-record.ts から分けました（single-record.ts からも再エクスポートしている）。
*/

import { AREAS, type AreaId } from "@study-shiken/joho1-core/topics";

/** 範囲（分野）の並び（記録のページの分野別の表と、はじめの画面の選択肢の順） */
export const SINGLE_GROUPS: readonly AreaId[] = AREAS.map((a) => a.id);

/**
 * 範囲（分野）の呼び名。
 *
 * @param area 分野の番号（null ならすべて）
 * @returns 「分野(3) コンピュータとプログラミング」や「すべての分野」
 */
export function groupLabel(area: AreaId | null): string {
  if (area === null) return "すべての分野";
  return `分野(${area}) ${AREAS.find((a) => a.id === area)?.name ?? ""}`;
}

/*
  ================================================================
  分野をいくつでも選べるようにするための道具（2026-12-01 UI の見直し。参考：過去問道場の「分野を選択」）
  ================================================================
  1問ずつのはじめの画面で、分野をチェックの枠（CheckTiles）で何個でも選べるようにしました。
  選んだ分野は「分野の番号の配列」で持ちます（すべて選んでいれば、全分野の配列）。

  ■ URL の ?area= の形
    今までのリンク（?area=1 ＝ 1つの分野）はそのまま読みます。複数のときは ?area=1,3 のように「,」で区切ります。
    ?area= がない・読めない値だけのときは「すべての分野」にします（今までと同じ動き）。
*/

/**
 * URL の ?area= を読んで、選ぶ分野の番号の配列にする。
 *
 * @param raw URL の値（"1"・"1,3" など。なければ null）
 * @returns 分野の番号の配列（AREAS の順。重なりや知らない値は捨てる）。読める値がなければ、すべての分野
 */
export function parseAreas(raw: string | null): AreaId[] {
  // split ＝ 文字を区切り文字で分けて配列にする。trim ＝ 前後の空白を取る
  const wanted = new Set((raw ?? "").split(",").map((s) => s.trim()));
  // AREAS の順に、URL に書かれていたものだけを残す（並びを分野の順にそろえ、知らない値は自然に捨てられる）
  const picked = SINGLE_GROUPS.filter((id) => wanted.has(String(id)));
  return picked.length > 0 ? picked : [...SINGLE_GROUPS];
}

/**
 * 選んだ分野の呼び名（はじめ・解いている途中・結果の画面の「出題範囲：…」に出す）。
 *
 * @param areas 選んだ分野の番号（AREAS の順）
 * @returns すべてなら「すべての分野」、1つなら「分野(3) コンピュータとプログラミング」、
 *          2つ以上なら「2つの分野（分野(1) 情報社会の問題解決、分野(3) コンピュータとプログラミング）」
 */
export function areasLabel(areas: readonly AreaId[]): string {
  if (areas.length === 0) return "分野を選んでいません";
  if (SINGLE_GROUPS.every((id) => areas.includes(id))) return groupLabel(null);
  if (areas.length === 1) return groupLabel(areas[0]);
  return `${areas.length}つの分野（${areas.map((a) => groupLabel(a)).join("、")}）`;
}
