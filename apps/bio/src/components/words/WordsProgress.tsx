"use client";
/*
  ================================================================
  WordsProgress：この端末で用語をどこまで覚えたか（章ごとの数）
  ================================================================
  /words のページの上に出します。記録はこの端末の localStorage にだけあるので、
  画面が出たあとに読みます（サーバーで HTML を作るときには、記録がないため。WordStudy.tsx の説明と同じ）。
*/

import { useEffect, useState } from "react";

import { summarize, type Progress } from "@study-shiken/bio-core/spaced";

import { readProgress } from "@/lib/word-progress";

/**
 * 章ごとの覚えた数。
 *
 * @param props.chapters 章の番号・名前と、その章の用語の slug
 */
export function WordsProgress({ chapters }: { chapters: { id: number; name: string; slugs: string[] }[] }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage はブラウザにしかないので、画面が出たあとに1回だけ読む
    setProgress(readProgress(new Set(chapters.flatMap((c) => c.slugs))));
    setNow(Date.now());
  }, [chapters]);

  /*
    記録を読む前（サーバーで作った最初の HTML と、読み込みの直後）も、読んだあとと同じ形（行の数・高さ）で出し、数だけ「…」にする。
    以前は「読んでいます…」の1行だけを出していたので、記録が出たときに下の用語の一覧が押し下げられ、
    表示がずれていました（Lighthouse の CLS）。同じ形にしておけば、数が入れ替わるだけで、ずれません。
  */
  const all = progress ? summarize(chapters.flatMap((c) => c.slugs), progress, now) : null;
  return (
    <div data-testid="words-progress" className="text-sm">
      <p className="font-bold">
        覚えた用語：{all ? `${all.mastered} / ${all.total}語（今日の復習 ${all.due}語）` : "記録を読んでいます…"}
      </p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {chapters.map((c) => {
          const s = progress ? summarize(c.slugs, progress, now) : null;
          return (
            <li key={c.id} className="flex justify-between gap-3">
              <span>
                第{c.id}章 {c.name}
              </span>
              <span className="tabular-nums">
                {s ? `${s.mastered}/${s.total}` : "…"}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-sub">記録は、この端末（ブラウザ）の中にだけ保存されています。2回続けて覚えていた用語を「覚えた」と数えます。</p>
    </div>
  );
}
