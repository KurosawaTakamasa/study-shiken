/*
  ================================================================
  TrainerPage：用語を覚える画面のページの外枠（/words/cards と /words/quiz で共通）
  ================================================================
  画面の動きは、ブラウザで動く部品 WordTrainer（同じフォルダ）にあります。
  この部品（サーバーの部品）は、用語のデータを覚える画面に要る項目だけに減らして渡します（src/lib/words-view.ts）。
  用語のデータは静的なページの中に入るので、一度開いたあとは、ネットワークが切れても、この画面のまま練習を続けられます
  （ページそのものはキャッシュしない決まりなので〈public/sw.js〉、オフラインで新しく開くことはできません）。

  WordTrainer は URL の「?topic=」を読む（useSearchParams）ので、<Suspense> の中に置きます。
  ビルドのときは fallback（読み込み中の表示）までを作り、ブラウザで URL を読んでから画面を出します。
*/

import { Suspense } from "react";

import { WORDS } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/ui/Card";
import { WordTrainer } from "@/components/words/WordTrainer";
import { toStudyWord } from "@/lib/words-view";

/**
 * 覚える画面のページ。
 *
 * @param props.mode "cards"（カード）か "quiz"（4択）
 * @param props.title ページの見出し
 * @param props.lead 見出しの下の説明
 */
export function TrainerPage({ mode, title, lead }: { mode: "cards" | "quiz"; title: string; lead: string }) {
  const words = WORDS.map(toStudyWord);
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語集", href: "/words" },
          { name: title, href: `/words/${mode}` },
        ]}
      />
      <PageHeader title={title} description={lead} />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <WordTrainer words={words} mode={mode} />
      </Suspense>
    </main>
  );
}
