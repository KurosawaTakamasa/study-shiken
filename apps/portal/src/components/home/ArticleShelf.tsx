/*
  ================================================================
  記事の段（試験1つ分の「まず読む」記事。2026-12-06 G-3。docs/spec/17-growth.md 3章）
  ================================================================
  前は、分野の記事を全部たたんだ一覧（押すと開く）にしていました。閉じた一覧は、開かないと何があるか分からず、
  記事を読んでもらえませんでした。そこで、試験ごとに「まず読む」記事（src/lib/home-content.ts の featured）を開いた形で出し、
  見出しの右に「すべて見る（n本）」のリンクを置きます。
  残りの記事は、分野ごとにまとめて「ほかの記事」の欄（CategorySection.tsx）にたたんで入れ、HTML から消さないようにします
  （検索エンジンが、トップから全部の記事へのリンクをたどれるように）。

  ■ 2026-12-13 の見直し（開発者の決定「案B」）：サムネイルをやめて、文字のリンクに
    前は記事1本ずつに色の濃い大きなサムネイル（01・02・03 と同じ絵が3回続く）を付けていて、
    ページ全体で約24枚の色の板が並び、主役の「試験のカード」より記事のほうが目立っていました。
    サムネイルは記事を見分ける手がかりにもならなかったので、文字のリンクにしました。
    開いて見せるのは「まず読む」の1本めだけ（何本出すかは CategorySection.tsx が決めて featured に入れる）。
    記事のリンク・テストの目印（shelf-<id>・featured-<slug>・all-articles-<id>）は前と同じです。

  だれが見ても同じ中身なので、サーバーで HTML を作る部品（"use client" なし）です。
*/

import type { ExamEntry } from "@/lib/exams";
import type { ArticleLink } from "@/lib/home-content";

/**
 * 試験1つ分の記事の段。
 *
 * @param props.exam 試験（記事の URL の頭と、名前に使う）
 * @param props.featured 開いて見せる「まず読む」記事（ふつうは1本）
 * @param props.total その試験の記事の本数（「すべて見る（n本）」の n）
 */
export function ArticleShelf({ exam, featured, total }: { exam: ExamEntry; featured: readonly ArticleLink[]; total: number }) {
  return (
    // <section> にしないのは、名前の付いた section は「目印（ランドマーク）」になり、読み上げソフトの目印の一覧が試験の数だけ増えて探しにくくなるため。
    // min-w-0 ＝ ます目（grid）の中の箱は、ふだん「中のいちばん長い語」より細くならず、スマホで画面の横にはみ出すため、細くなってよいと伝える
    <div className="min-w-0 rounded-xl border border-line/70 bg-paper px-4 pt-1 pb-3" data-testid={`shelf-${exam.id}`}>
      {/*
        見出しの行：左に「◯◯の記事」、右に「すべて見る（n本）＞」。
        見た目の文字は短くし、読み上げでは sr-only（画面には出さず、読み上げソフトだけが読む文字）で「◯◯の記事を」を足して、
        「◯◯の記事をすべて見る（n本）」と、どの試験の記事か分かるリンクの名前にする。
      */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="min-w-0 text-sm font-bold text-ink">{exam.name}の記事</h3>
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
      <ul className="space-y-1.5 text-sm">
        {featured.map((a) => (
          <li key={a.slug}>
            {/* 「まず読む」の小さな印（文字なので、読み上げでも「まず読む」と伝わる） */}
            <span className="mr-2 rounded bg-tint px-1.5 py-0.5 text-xs font-bold text-navy">まず読む</span>
            {/*
              別のサイト（サブドメイン）の記事なので、ふつうの <a> を使う。
              下線は薄い線の色（decoration-line）にして、リンクだと分かるけれど、うるさくないようにする。マウスを乗せると濃くなる
            */}
            <a
              href={`${exam.url}/articles/${a.slug}`}
              // [overflow-wrap:anywhere] ＝ 1行に入りきらない長い語（「…プラクティショナー（CLF-C02）とは？」など）だけは、途中で折ってよい
              className="text-navy underline decoration-line underline-offset-4 [overflow-wrap:anywhere] hover:decoration-navy"
              data-testid={`featured-${a.slug}`}
            >
              {a.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
