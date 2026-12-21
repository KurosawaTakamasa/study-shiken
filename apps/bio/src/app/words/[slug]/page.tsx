/*
  ================================================================
  /words/[slug]：用語1つのページ（意味・くわしい説明・図・例・まちがえやすい用語・関係する用語・練習への案内）
  ================================================================
  「生物基礎 ○○とは」と検索した人が、意味をすぐ読めて、そのまま覚える・解くに進めるようにするページです
  （2026-11-29 開発者の依頼「SEO対策も万全に」）。用語は約200あり、ビルドのときにすべてのページを作ります（generateStaticParams）。

  ■ 構造化データ（検索エンジン向け。画面には出ない）
    DefinedTerm   … 「この用語集の中の1つの用語と、その意味」。章の用語集（DefinedTermSet。章のページ）を inDefinedTermSet で指す
    BreadcrumbList … パンくず（部品 Breadcrumbs が出す）
    FAQPage       … ページの下の「よくある質問」（画面に出す質問と同じ配列から作る。画面にない質問を書くのは Google の決まりで禁止）

  ■ 中身は授業資料の正本だけ
    用語のデータ（packages/bio-core/data/terms）は授業資料に書いてあることだけで作り、出典（スライドの番号）をページに出します。

  ■ params を <Suspense> で囲まずに読む理由
    回のページ（src/app/sets/[setId]/page.tsx）と同じです。generateStaticParams ですべての用語を渡しているので、
    ビルドのときにページ全体を HTML にでき、「読み込んでいます…」から本文への入れ替わり（表示のずれ）が起きません。
*/

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { fieldName } from "@study-shiken/bio-core/fields";
import { findTerm, findTermByName, lectureName, relatedTerms, TERMS, termsOfField, type Term } from "@study-shiken/bio-core/terms";
// withBasePath ＝ 住所の頭（/bio）を付ける関数（2026-12-21。docs/spec/23-path-migration.md）
import { withBasePath } from "@study-shiken/ui/base-path";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LINK_CLASS, StudyLinks, TermChips } from "@/components/words/WordLinks";
import { SITE_NAME } from "@/lib/brand";
import { faqJsonLd } from "@/lib/seo";
import { chapterPath, definedTermJsonLd, lectureAnchor, termDescription, termPath, termTitle } from "@/lib/words";

/*
  instant = false ＝ 「このページへの移動は、待つことがあってよい」という指定（Cache Components の確かめの対象から外す。
  node_modules/next/dist/docs の route-segment-config/instant.md）。
  params を <Suspense> で囲まずに読むと、開発サーバーが「移動がすぐに終わらないかもしれない」と警告を出します。
  ただし、知っている値（generateStaticParams に渡したもの）のページはビルドのときに全部作ってあり、
  本番では先読み（prefetch）で中身も届いているので、移動はすぐ終わります。待つのは、知らない値（404 になる URL）のときだけです。
  表示のずれ（CLS）をなくし、本文を最初の HTML に入れること（SEO）を優先して、この指定にしています。
*/
export const instant = false;

/** ビルドのときに作るページ（すべての用語） */
export function generateStaticParams() {
  return TERMS.map((t) => ({ slug: t.slug }));
}

/**
 * 用語ごとの題名・説明・正規の URL・SNS のカード。
 * SNS の画像は、同じフォルダの opengraph-image.tsx が用語ごとに作る（Next.js が自動で og:image に入れる）。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/words/[slug]">) {
  const { slug } = await params;
  const t = findTerm(slug);
  if (!t) return {};
  const title = termTitle(t);
  const description = termDescription(t);
  return {
    title,
    description,
    alternates: { canonical: termPath(t.slug) },
    openGraph: { type: "article", siteName: SITE_NAME, locale: "ja_JP", url: termPath(t.slug), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * 用語のページ（外枠）。中身は TermBody が作る。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export default async function TermPage({ params }: PageProps<"/words/[slug]">) {
  const { slug } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <TermBody slug={slug} />
    </main>
  );
}

/**
 * よくある質問（「○○とは？」と、まちがえやすい用語との違い）。画面と構造化データの両方に使う。
 *
 * @param t 用語
 */
function faqOf(t: Term): { q: string; a: string }[] {
  return [
    { q: `${t.term}とは何ですか？`, a: `${t.meaning}${t.detail ? t.detail : ""}` },
    ...t.confusables.map((c) => ({ q: `${t.term}と${c.term}の違いは？`, a: c.note })),
  ];
}

/**
 * 用語のページの中身。
 *
 * @param props.slug URL の [slug] の文字（一覧にない用語なら 404）
 */
function TermBody({ slug }: { slug: string }) {
  const t = findTerm(slug);
  if (!t) notFound();
  const inChapter = termsOfField(t.field);
  const i = inChapter.findIndex((x) => x.slug === t.slug);
  const prev = inChapter[i - 1];
  const next = inChapter[i + 1];
  const faq = faqOf(t);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...definedTermJsonLd(t) }} />
      <JsonLd data={faqJsonLd(faq)} />
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語", href: "/words" },
          { name: `第${t.field}章 ${fieldName(t.field)}`, href: chapterPath(t.field) },
          { name: t.term, href: termPath(t.slug) },
        ]}
      />

      <article className="space-y-6" data-testid="term-page">
        <header>
          <p className="text-sm font-bold text-sub">生物基礎の用語</p>
          <h1 className="mt-1 text-3xl font-bold break-words text-navy">{t.term}とは</h1>
          <p className="mt-1 text-sub">
            読み：{t.reading}
            {t.aliases.length > 0 && `　別名：${t.aliases.join("、")}`}
          </p>
        </header>

        <section aria-labelledby="meaning" className="rounded-lg border-2 border-navy/30 bg-paper p-5">
          <h2 id="meaning" className="text-sm font-bold text-sub">
            意味
          </h2>
          <p className="mt-1 text-lg leading-relaxed" data-testid="term-meaning">
            {t.meaning}
          </p>
          {t.detail && <p className="mt-3 leading-relaxed">{t.detail}</p>}
          {t.advanced && <p className="mt-3 text-sm text-sub">（この用語は、授業資料で「発展」として扱っています）</p>}
        </section>

        {t.figure?.src && t.figure.width && t.figure.height && (
          <figure className="rounded-lg border border-line bg-paper p-3">
            {/*
              next/image ＝ 画面の幅に合った大きさの画像を作って配る部品。sizes で「スマホでは画面の幅、PC では 720px まで」と伝え、
              スマホで大きすぎる画像を読まないようにする（表示の速さのため）。
              preload ＝ ページを読み始めてすぐ、この画像を先に読む指定（Next.js 16 で priority から名前が変わった）。
              図は意味の説明のすぐ下にあり、スマホでも最初の画面に入るので、ページでいちばん大きく描かれるもの（LCP）になる。
              以前は遅れて読む（lazy）にしていたため、表示が遅く見えていた（2026-11-29 の Lighthouse。lcp-lazy-loaded）。
            */}
            <Image
              preload
              src={withBasePath(t.figure.src)} // 住所の頭（/bio）を付ける（next/image は src に頭を自動では付けない。2026-12-21）
              alt={t.figure.alt}
              width={t.figure.width}
              height={t.figure.height}
              sizes="(max-width: 768px) 100vw, 720px"
              className="mx-auto h-auto w-full max-w-[720px] rounded-md"
            />
            {/* 図の中身は alt で伝えているので、説明の文では出どころだけを書く（読み上げで同じ文を2回読ませないため） */}
            <figcaption className="mt-2 text-xs text-sub">図：授業資料の自作の図</figcaption>
          </figure>
        )}

        {t.examples.length > 0 && (
          <section aria-labelledby="examples">
            <h2 id="examples" className="section-title mb-2">
              例
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              {t.examples.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>
        )}

        {t.confusables.length > 0 && (
          <section aria-labelledby="confusables">
            <h2 id="confusables" className="section-title mb-2">
              まちがえやすい用語
            </h2>
            <ul className="space-y-2">
              {t.confusables.map((c) => {
                const target = findTermByName(c.term);
                return (
                  <li key={c.term} className="rounded-md border border-line bg-paper p-3">
                    <p className="font-bold">
                      {target ? (
                        <Link href={termPath(target.slug)} className={LINK_CLASS}>
                          {c.term}
                        </Link>
                      ) : (
                        c.term
                      )}
                    </p>
                    <p className="mt-1 text-sm">{c.note}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section aria-labelledby="related">
          <h2 id="related" className="section-title mb-2">
            関係する用語
          </h2>
          <TermChips terms={relatedTerms(t)} label="関係する用語" />
        </section>

        <section aria-labelledby="lecture" className="text-sm">
          <h2 id="lecture" className="section-title mb-1">
            授業のどこで学ぶか
          </h2>
          <p>
            第{t.field}章「{fieldName(t.field)}」のレクチャー {t.lec}「{lectureName(t.lec)}」（
            <Link href={`${chapterPath(t.field)}#${lectureAnchor(t.lec)}`} className={LINK_CLASS}>
              このレクチャーの用語
            </Link>
            ）。レクチャーの番号は、授業資料と YouTube の「30秒でわかる 高校生物」と同じ番号です。
          </p>
          <p className="mt-1 text-sub">出典：授業資料 {t.sources.map((s) => `「${s.file.replace(/\.pptx$/, "")}」スライド ${s.slides.join("・")}`).join("、")}</p>
        </section>

        <StudyLinks field={t.field} />

        <section aria-labelledby="faq">
          <h2 id="faq" className="section-title mb-2">
            よくある質問
          </h2>
          <div className="space-y-3">
            {faq.map((f) => (
              <div key={f.q} className="rounded-md border border-line bg-paper p-4">
                <h3 className="font-bold">{f.q}</h3>
                <p className="mt-1">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 同じ章の前後の用語（順に読み進められるように） */}
        <nav aria-label="前後の用語" className="flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm">
          {prev ? (
            <Link href={termPath(prev.slug)} className={LINK_CLASS} rel="prev">
              ← {prev.term}
            </Link>
          ) : (
            <span />
          )}
          <Link href={chapterPath(t.field)} className={LINK_CLASS}>
            第{t.field}章の用語の一覧
          </Link>
          {next ? (
            <Link href={termPath(next.slug)} className={LINK_CLASS} rel="next">
              {next.term} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </>
  );
}
