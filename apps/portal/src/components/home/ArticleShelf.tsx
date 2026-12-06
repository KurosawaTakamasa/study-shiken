/*
  ================================================================
  記事の段（試験1つ分の「まず読む3本」。2026-12-06 G-3。docs/spec/17-growth.md 3章）
  ================================================================
  前は、分野の記事を全部たたんだ一覧（押すと開く）にしていました。閉じた一覧は、開かないと何があるか分からず、
  記事を読んでもらえませんでした。そこで、試験ごとに「まず読む3本」（src/lib/home-content.ts の featured）を、
  絵柄つきのサムネイルのカードで開いた形で出し、見出しの右に「◯◯の記事をすべて見る（n本）」のリンクを置きます。
  残りの記事は、分野ごとにまとめて「ほかの記事」の欄（CategorySection.tsx）にたたんで入れ、HTML から消さないようにします
  （検索エンジンが、トップから全部の記事へのリンクをたどれるように）。

  ■ 並べ方
    PC の見た目：3列のます目。スマホ・タブレットの見た目：横に流れる1列（HSCROLL。試験のカードと同じ）。
    サムネイルは低い形（compact。横長 3:1）にして、1枚が画面の大半を占めないようにする。

  だれが見ても同じ中身なので、サーバーで HTML を作る部品（"use client" なし）です。
*/

import { HSCROLL, HSCROLL_ITEM, ThumbCard } from "@study-shiken/ui/MobileParts";

import { examMotif } from "@/components/home/ExamCard";
import type { ExamEntry } from "@/lib/exams";
import type { ArticleLink } from "@/lib/home-content";

/**
 * 試験1つ分の記事の段。
 *
 * @param props.exam 試験（記事の URL の頭と、名前・色に使う）
 * @param props.featured まず読む記事（3本まで）
 * @param props.total その試験の記事の本数（「すべて見る（n本）」の n）
 */
export function ArticleShelf({ exam, featured, total }: { exam: ExamEntry; featured: readonly ArticleLink[]; total: number }) {
  const motif = examMotif(exam.id);
  return (
    // <section> にしないのは、名前の付いた section は「目印（ランドマーク）」になり、読み上げソフトの目印の一覧が試験の数だけ増えて探しにくくなるため
    <div className="mt-5" data-testid={`shelf-${exam.id}`}>
      {/*
        見出しの行：左に「◯◯の記事」、右に「すべて見る（n本）＞」。同じ行に置くのは、スマホで試験ごとに1行ずつ短くするため
        （試験は8つあるので、別の行にすると、ページが 350px ほど長くなった）。
        見た目の文字は短くし、読み上げでは sr-only（画面には出さず、読み上げソフトだけが読む文字）で「◯◯の記事を」を足して、
        「◯◯の記事をすべて見る（n本）」と、どの試験の記事か分かるリンクの名前にする。
      */}
      <div className="mb-1 flex items-center justify-between gap-3">
        <h3 className="min-w-0 text-base font-bold text-navy">{exam.name}の記事</h3>
        <a
          href={`${exam.url}/articles`}
          className="inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-bold whitespace-nowrap text-sub hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          data-testid={`all-articles-${exam.id}`}
        >
          <span className="sr-only">{exam.name}の記事を</span>
          すべて見る（{total}本）
          <span aria-hidden="true">＞</span>
        </a>
      </div>
      <ul className={`grid gap-4 sm:grid-cols-3 ${HSCROLL}`}>
        {featured.map((a, i) => (
          <li key={a.slug} className={HSCROLL_ITEM}>
            {/* 別のサイト（サブドメイン）の記事なので、ThumbCard の中ではふつうの <a> になる（https:// で始まるため） */}
            <ThumbCard
              href={`${exam.url}/articles/${a.slug}`}
              title={a.title}
              // サムネイルの数字は「読む順」（01・02・03）。飾りなので読み上げない（題名がリンクの名前になる）
              mark={String(i + 1).padStart(2, "0")}
              // 「まず読む」の印は、見出しではなくサムネイルに添える（見出しの行を1行に収めるため）
              caption={`まず読む・${exam.id.toUpperCase()}`}
              color={motif ? `var(--color-exam-${exam.id})` : undefined}
              art={motif ?? undefined}
              kind="article"
              seed={i}
              compact
              testId={`featured-${a.slug}`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
