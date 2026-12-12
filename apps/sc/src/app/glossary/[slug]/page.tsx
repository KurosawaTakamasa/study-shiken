/*
  ================================================================
  /glossary/[slug]：用語1つの詳しい解説（情報処理安全確保支援士の用語集。2026-12-06）
  ================================================================
  問題の解説の中の用語のリンク（packages/cert-ui の ExplanationView）と、用語集の一覧（/glossary）から来るページです。
  「〇〇とは」と検索した人が、意味をすぐ読めて、そのまま練習に進めるようにします。

  ■ 中身（上から）
    パンくず → 見出し（用語・読み・英語・別名・分類）→ ひとことで言うと（summary）→ 詳しい解説（body）
    → 関係する用語 → この用語が出る分野の練習 → 出典
    詳しい解説は、問題の解説と同じ部品（ExplanationView）で描きます。前提知識の箱・やりとりの図・表・流れの図が、
    問題の解説と同じ見た目になり、読む人が迷わないためです。
    この解説の中の用語は、リンクにしません（このページは、どこからでも読める「ふつうの記事」なので、
    ほかの語は「関係する用語」の欄から、ゆっくりたどれるようにする。本文がリンクだらけになるのを避けるため）。

  ■ 問題の答えは出さない
    用語の一般的な説明だけで、問題の正解・解説の文は入れていません（src/lib/glossary.ts の説明）。

  ■ 構造化データ
    DefinedTerm（「この用語集〈DefinedTermSet〉の中の1語と、その意味」）と BreadcrumbList（パンくず）。

  ■ 静的なページ（ensureStatic = "navigation"）と、知らない slug
    すべての語のページを、ビルドのときに作ります（generateStaticParams）。回のページ（src/app/sets/[setId]/page.tsx）と同じく、
    Cloudflare Workers の上では、知らない slug でページを作ろうとすると止まってしまうので、
    一覧にない slug は src/proxy.ts が、ページを作る前に 404 へ回します。
*/

import { ExplanationView } from "@study-shiken/cert-ui/components/ExplanationView";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Ext } from "@/components/article/ArticlePage";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { formatArticleDate } from "@/lib/articles";
import {
  categoryAnchor,
  definedTermPageJsonLd,
  findGlossary,
  GLOSSARY,
  GLOSSARY_PATH,
  glossaryPath,
  glossaryTitle,
  practiceLinksOf,
  relatedTerms,
} from "@/lib/glossary";
import { sitePageMetadata } from "@/lib/seo";

/** 上の説明の ensureStatic（ページを、中身まで丸ごとビルドのときに作る） */
export const ensureStatic = "navigation";

/*
  instant = false ＝ 「このページへの移動は、待つことがあってよい」という指定（開発サーバーの「移動がすぐ終わるか」の確かめから外す。
  node_modules/next/dist/docs の route-segment-config/instant.md）。生物の用語のページ（apps/bio/src/app/words/[slug]/page.tsx）と同じです。
  params を <Suspense> で囲まずに読むと、開発サーバーが「移動がすぐに終わらないかもしれない」と注意を出します。
  ただし、すべての語のページはビルドのときに作ってあり（ensureStatic と generateStaticParams）、本番では先読みで中身も届くので、
  移動はすぐ終わります。<Suspense> で囲むと、読み込み中の文字から本文への入れ替わり（表示のずれ）が起きうるので、こちらにしました。
*/
export const instant = false;

/** ビルドのときに作るページ（すべての語） */
export function generateStaticParams() {
  return GLOSSARY.map((e) => ({ slug: e.slug }));
}

/**
 * 語ごとの題名・説明・正規の URL・SNS のカード。
 * generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/glossary/[slug]">) {
  const { slug } = await params;
  const e = findGlossary(slug);
  if (!e) return {};
  return sitePageMetadata({ title: glossaryTitle(e), description: e.summary, path: glossaryPath(e.slug) });
}

/** リンクの見た目（記事と同じ） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 用語のページ。
 * params は Promise（あとで中身が届く値）。generateStaticParams ですべての語を渡しているので、ビルドのときに中身まで HTML にできる。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export default async function GlossaryTermPage({ params }: PageProps<"/glossary/[slug]">) {
  const { slug } = await params;
  const e = findGlossary(slug);
  if (!e) notFound();
  const related = relatedTerms(e);
  const practices = practiceLinksOf(e);
  // 別の呼び方（英語の名前と別名）を、見出しの下に1行で出す
  const names = [e.en, ...(e.aliases ?? [])].filter((x): x is string => Boolean(x));

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <JsonLd data={definedTermPageJsonLd(e)} />
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語集", href: GLOSSARY_PATH },
          { name: e.term, href: glossaryPath(e.slug) },
        ]}
      />

      <article className="space-y-6" data-testid="glossary-term">
        <header>
          <p className="text-sm font-bold text-sub">
            情報処理安全確保支援士の用語集　／
            <Link href={`${GLOSSARY_PATH}#${categoryAnchor(e.category)}`} className={LINK_CLASS}>
              {e.category}
            </Link>
          </p>
          <h1 className="mt-1 text-2xl font-bold break-words text-navy sm:text-3xl">{e.term}とは</h1>
          <p className="mt-1 text-sm text-sub">
            読み：{e.reading}
            {names.length > 0 && `　別名・英語：${names.join("、")}`}
          </p>
        </header>

        {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰め、大きな字の要約の文を1行に多く入れる（2026-12-12） */}
        <section aria-labelledby="summary" className="rounded-lg border-2 border-navy/30 bg-paper p-5 max-sm:p-3">
          <h2 id="summary" className="text-sm font-bold text-sub">
            ひとことで言うと
          </h2>
          <p className="mt-1 text-lg leading-relaxed" data-testid="glossary-summary">
            {e.summary}
          </p>
        </section>

        <section aria-labelledby="detail">
          <h2 id="detail" className="section-title mb-3">
            くわしい解説
          </h2>
          {/* 問題の解説と同じ部品・同じ枠の見た目（薄い色の地と左の線） */}
          <div className="rounded-r-md border-l-4 border-navy/45 bg-[#f6f8fb] px-3 py-3 text-sm sm:px-4">
            <ExplanationView expl={e.body} />
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related">
            <h2 id="related" className="section-title mb-3">
              関係する用語
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2" data-testid="glossary-related">
              {related.map((r) => (
                <li key={r.slug} className="rounded-md border border-line bg-paper p-3">
                  <Link href={glossaryPath(r.slug)} className={`font-bold ${LINK_CLASS}`}>
                    {r.term}
                  </Link>
                  <p className="mt-1 text-xs leading-relaxed text-sub">{r.summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {practices.length > 0 && (
          <section aria-labelledby="practice" className="rounded-lg border border-line bg-paper p-4">
            <h2 id="practice" className="mb-2 font-bold text-navy">
              この用語が出る分野の練習
            </h2>
            <ul className="space-y-2 text-sm" data-testid="glossary-practice">
              {practices.map((p) => (
                <li key={p.id}>
                  <Link href={p.listHref} className={LINK_CLASS}>
                    分野{p.id}：{p.name}
                  </Link>
                  {p.firstSet && (
                    <>
                      　／
                      <Link href={p.firstSet.href} className={LINK_CLASS}>
                        {p.firstSet.title}を解く（登録なし）
                      </Link>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="sources">
          <h2 id="sources" className="section-title mb-2">
            出典
          </h2>
          <p className="mb-2 text-sm text-sub">この用語の説明は、次の資料で確かめました（カッコの中は、確かめた日です）。</p>
          <ul className="list-disc space-y-2 pl-6 text-sm" data-testid="glossary-sources">
            {e.sources.map((s) => (
              <li key={s.url}>
                <Ext href={s.url}>{s.title}</Ext>（確かめた日：{formatArticleDate(s.checked)}）
                <span className="block break-all text-xs text-sub">{s.url}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm">
          <Link href={GLOSSARY_PATH} className={LINK_CLASS}>
            用語集の一覧へ戻る
          </Link>
        </p>
      </article>
    </main>
  );
}
