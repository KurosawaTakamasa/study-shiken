"use client";
/*
  ================================================================
  SetList：セット一覧（模擬試験・練習で共通）
  ================================================================
  セット名・問題数・標準の試験時間・無料／有料・前回の得点を、カードの形で並べます
  （docs/spec/03-features.md 3章）。

  "use client" にしているのは、「前回の得点」がログイン状態やブラウザの保存場所によって変わり、
  ブラウザで読む必要があるためです（useLastResults）。セットの情報そのものは、
  ページ（サーバー側）が sets.json から読んで、props で渡します。

  有料セットにも、だれでも開始画面までは進めます。開始画面で、ゲストにはログインを、
  有料会員でない人には案内を出し、サーバー（Lambda）でも権利を確かめます。
*/

import Link from "next/link";

import { lastResultLabel, useLastResults } from "@/lib/use-last-results";

/** 一覧に出すセットの情報（画面に渡すのは表示に使う項目だけ） */
export type SetListItem = {
  id: string;
  title: string;
  questionCount: number;
  minutes: number | null;
  isFree: boolean;
};

/**
 * セット一覧。
 *
 * @param props.sets 並べるセット（第1回から）
 */
export function SetList({ sets }: { sets: SetListItem[] }) {
  const last = useLastResults(sets.map((s) => s.id));

  return (
    <ul className="grid gap-2 sm:grid-cols-2" data-testid="set-list">
      {sets.map((s) => (
        <li key={s.id}>
          <Link
            href={`/sets/${s.id}`}
            className="block rounded-md border border-line bg-paper px-4 py-3 hover:border-navy"
            data-set-id={s.id}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-bold">{s.title}</span>
              {/* 無料・有料は、色ではなく文字と記号で示す */}
              <span className="shrink-0 text-xs text-sub">{s.isFree ? "無料" : "🔒 有料"}</span>
            </span>
            <span className="mt-1 flex flex-wrap justify-between gap-x-3 text-sm text-sub">
              <span>
                {s.questionCount}問・{s.minutes === null ? "時間制限なし" : `${s.minutes}分`}
              </span>
              <span data-testid="last-score">
                前回：{last.ready ? lastResultLabel(last.bySetId[s.id]) : "…"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
