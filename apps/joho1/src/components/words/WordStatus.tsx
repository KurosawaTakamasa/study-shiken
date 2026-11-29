"use client";
/*
  ================================================================
  WordStatus：用語のページに出す「この用語の覚え具合」（端末の中の記録から）
  ================================================================
  用語のページ（/words/<slug>）は、だれが見ても同じ静的なページです。覚え具合は人によって違い、端末の中（localStorage）にしかないので、
  この小さな部品だけをブラウザで動かして出します（"use client"）。
  用語のデータ（150語ぶん）は読み込みません（このページの JavaScript を小さくして、表示を速くするため）。
*/

import { useWordProgress } from "@/lib/use-word-progress";
import { levelLabel } from "@/lib/words-view";

/**
 * この用語の覚え具合。まだ読めていない（サーバーで作った最初の表示）ときは何も出さない。
 *
 * @param props.slug 用語の slug
 */
export function WordStatus({ slug }: { slug: string }) {
  const { progress, ready } = useWordProgress();
  if (!ready) return null;
  const p = progress[slug];
  return (
    <p className="mt-4 rounded-md bg-bg px-3 py-2 text-sm" data-testid="word-status">
      この端末の記録：{levelLabel(p?.level)}
      {p && p.level > 0 && <span className="ml-2 text-sub">（次の復習 {p.due}）</span>}
    </p>
  );
}
