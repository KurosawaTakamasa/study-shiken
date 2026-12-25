/*
  /sme/articles/<slug>：診断士の試験対策記事1本のページ。
  題名などは src/lib/sme-articles.ts、本文は bodies.tsx から読み、ここでは外枠（パンくず・見出し・目次・出典・ほかの記事・構造化データ）を作る。
  だれが見ても同じ内容なので、ビルドのときに HTML にしておく（generateStaticParams）。
*/
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@study-shiken/ui/Button";
import { Card, PageHeader } from "@study-shiken/ui/Card";
import { Icon } from "@study-shiken/ui/icons";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { AUTHOR_TITLE, SITE_NAME, SITE_ORIGIN } from "@/lib/brand";
import { AUTHOR, OG_IMAGE, ORGANIZATION, faqJsonLd, publicPage } from "@/lib/seo";
import { getSmeArticle, SME_ARTICLES, SME_ARTICLES_DATE } from "@/lib/sme-articles";
import { Tile } from "../../Tile";
import { BODIES } from "./bodies";
import { LINK } from "./parts";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SME_ARTICLES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const article = getSmeArticle((await params).slug);
  if (!article) notFound();
  return publicPage(`/sme/articles/${article.slug}`, article.title, article.description);
}

export default async function Page({ params }: Props) {
  const article = getSmeArticle((await params).slug);
  if (!article) notFound();
  const { content, toc, sources, faq } = BODIES[article.slug];
  const path = `/sme/articles/${article.slug}`;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      {/* 「このページは記事で、題名・日付・書き手はこれです」と検索エンジンに伝える */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.heading,
          description: article.description,
          datePublished: SME_ARTICLES_DATE,
          dateModified: SME_ARTICLES_DATE,
          inLanguage: "ja",
          mainEntityOfPage: SITE_ORIGIN + path,
          image: OG_IMAGE.url,
          author: AUTHOR,
          publisher: ORGANIZATION,
        }}
      />
      {/* 画面に出している質問と同じ配列から作る（画面にない質問を書くのは認められていないため） */}
      {faq && <JsonLd data={faqJsonLd(faq)} />}
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name: "試験対策記事", href: "/sme/articles" },
          { name: article.heading, href: path },
        ]}
      />
      <article className="mt-6">
        <PageHeader eyebrow={"中小企業診断士 第1次試験・" + article.kind} title={article.heading}>
          <p className="text-sm text-sub">
            公開日：<time dateTime={SME_ARTICLES_DATE}>2026年12月26日</time>
          </p>
        </PageHeader>
        <Card>
          {toc && (
            <nav aria-labelledby="toc" className="mb-8 rounded-xl border border-line bg-bg p-4">
              <h2 id="toc" className="mb-2 font-bold">
                目次
              </h2>
              <ol className="list-decimal space-y-1 pl-6">
                {toc.map(([id, title]) => (
                  <li key={id}>
                    <a href={"#" + id} className={LINK}>
                      {title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="space-y-5 leading-8 text-ink">{content}</div>
          {faq && (
            <section aria-labelledby="faq" className="mt-10">
              <h2 id="faq" className="section-title mb-4">
                よくある質問
              </h2>
              <dl className="space-y-5 leading-8">
                {faq.map(({ q, a }) => (
                  <div key={q}>
                    <dt className="font-bold">{q}</dt>
                    <dd className="mt-1">{a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {sources && (
            <section aria-labelledby="sources" className="mt-10">
              <h2 id="sources" className="section-title mb-3">
                出典
              </h2>
              <p className="mb-2 text-sm leading-6 text-sub">
                2026年12月26日に確かめました。日程や制度は変わることがあるので、申し込む前に協会の最新の試験案内を確認してください。
              </p>
              <ul className="list-disc space-y-1 pl-6 text-sm leading-6">
                {sources.map(([label, url]) => (
                  <li key={url}>
                    <a href={url} className={LINK} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="mt-10 border-t border-line pt-4 text-sm leading-6 text-sub">
            書いた人：{SITE_NAME} 運営者（{AUTHOR_TITLE}）。
            <Link href="/about" className={LINK}>
              運営者について
            </Link>
          </p>
        </Card>
      </article>
      <Card className="mt-6">
        <p className="font-bold text-ink">読んだら、1科目だけ解いてみませんか</p>
        <p className="mt-1 leading-7 text-sub">各科目の練習50問は、登録しなくても解けます。全問に解説つきです。</p>
        <Link href="/sme#practice" className={buttonClass("primary", "lg", "mt-4")}>
          科目を選んで練習する
        </Link>
      </Card>
      <section aria-labelledby="others" className="mt-10">
        <h2 id="others" className="section-title mb-3">
          ほかの試験対策記事
        </h2>
        <div className="grid gap-3">
          {SME_ARTICLES.filter((a) => a.slug !== article.slug).map((a) => (
            <Tile key={a.slug} href={"/sme/articles/" + a.slug} badge={<Icon name="article" size={20} />} title={a.heading} meta={a.kind} />
          ))}
        </div>
      </section>
    </main>
  );
}
