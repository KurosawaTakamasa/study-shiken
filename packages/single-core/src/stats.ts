/*
  ================================================================
  1問ずつの記録の集計（記録のページの「1問ずつの記録」の欄と、1回分の結果の画面）
  ================================================================
  記録のページに出す中身は、4つのサイト（基本情報・AWS AI・情報Ⅰ・生物）で同じ形にそろえています（2026-11-30 開発者の依頼）。
    1. 1問ずつで解いた数（のべ）・正解の数・正答率と、解いた問題の種類の数・出してよい問題の総数（「120問中 45問を解いた」）
    2. 分野別の正答率（1問ずつの解答だけ）
    3. 間違えた問題の一覧：最後に解いたときに不正解だった問題（後で正解したら消える）
  情報Ⅰ・生物は、この関数で端末の中の記録（record.ts）から作ります。

  ■ 出してよい問題にない記録は数えない
    問題を出題から外したとき（誤りが見つかったときなど）、その問題の題や分野はもう画面に渡されません。
    そのような記録が数に入ると、分野別の合計と全体の数が合わなくなるので、集計の前に外します。

  ブラウザにも DB にも触れない純粋な関数なので、stats.test.ts で単体テストしています。
*/

import { lastResults, type SingleAttempt } from "./record";

/** 正答率（0〜100 の整数）。1問も解いていなければ null（「0%」と出すと、全部間違えたように見えるため） */
export function rateOf(correct: number, answered: number): number | null {
  return answered === 0 ? null : Math.round((correct / answered) * 100);
}

/**
 * 1回分（「開始する」から「終了する」まで）に解いた数・正解の数・正答率をまとめる（結果の画面で使う）。
 *
 * @param log この回に解いた問題の記録（解いた順）
 * @returns 解いた数・正解の数・正答率（1問も解いていなければ null）
 */
export function summarizeSession(log: readonly { correct: boolean }[]): { answered: number; correct: number; rate: number | null } {
  const correct = log.filter((x) => x.correct).length;
  return { answered: log.length, correct, rate: rateOf(correct, log.length) };
}

/** 出してよい問題1問の情報（サーバーが reviewed・published の問題から作り、画面に渡すもの。正解は入らない） */
export type CatalogItem<G extends string | number> = { id: string; group: G; title: string };

/** 分野1つ分の数 */
export type GroupStat<G> = { group: G; answered: number; correct: number; rate: number | null };

/** 間違えた問題の一覧の1行 */
export type WrongItem<G> = { id: string; title: string; group: G; at: string };

/** 記録のページの「1問ずつの記録」の中身 */
export type SingleRecordStats<G> = {
  /** 1問ずつで解いた数（のべ。同じ問題を2回解いたら2） */
  answered: number;
  /** そのうち正解の数 */
  correct: number;
  /** 正答率（0〜100。記録がなければ null） */
  rate: number | null;
  /** 解いた問題の種類の数（同じ問題は1つと数える） */
  solved: number;
  /** 出してよい問題の総数 */
  total: number;
  /** 分野別（groups の順。記録のない分野も 0 として入れる） */
  byGroup: GroupStat<G>[];
  /** 最後に解いたときに不正解だった問題（最後に解いた日の新しい順） */
  wrong: WrongItem<G>[];
};

/**
 * 端末の中の記録を、記録のページに出す形にまとめる。
 *
 * @param attempts この端末の1問ずつの記録
 * @param catalog 出してよい問題の一覧（ID・分野・題）
 * @param groups 分野の並び（分野別の表の順）
 * @returns 集計の結果
 */
export function recordStats<G extends string | number>(
  attempts: readonly SingleAttempt[],
  catalog: readonly CatalogItem<G>[],
  groups: readonly G[],
): SingleRecordStats<G> {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  // 出してよい問題にない記録は数えない（ファイル先頭の説明）
  const valid = attempts.filter((a) => byId.has(a.id));
  const correct = valid.filter((a) => a.correct).length;
  const last = lastResults(valid);

  const byGroup = groups.map((g) => {
    const mine = valid.filter((a) => byId.get(a.id)!.group === g);
    const ok = mine.filter((a) => a.correct).length;
    return { group: g, answered: mine.length, correct: ok, rate: rateOf(ok, mine.length) };
  });

  const wrong = [...last.entries()]
    .filter(([, r]) => !r.correct)
    .map(([id, r]) => {
      const c = byId.get(id)!;
      return { id, title: c.title, group: c.group, at: r.at };
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));

  return { answered: valid.length, correct, rate: rateOf(correct, valid.length), solved: last.size, total: catalog.length, byGroup, wrong };
}
