/*
  ================================================================
  /words：生物基礎の用語（覚える機能の入口と、全用語の一覧）
  ================================================================
  2026-11-29 開発者の依頼「単語を覚える機能をつける」。
  上に「カードで覚える」「4択クイズ」と、この端末での覚えた数（WordsProgress）、下に章ごとの全用語へのリンクを並べます。
  全用語へのリンクをこのページに置くのは、検索エンジンがすべての用語のページを見つけられるようにするためと、
  目当ての用語をすぐ探せるようにするためです。

  構造化データ：DefinedTermSet（生物基礎の用語の全体。章ごとの用語集〈章のページ〉を hasPart で指す）と、パンくず。
*/

import Link from "next/link";

import { TERMS } from "@study-shiken/bio-core/terms";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { LINK_CLASS } from "@/components/words/WordLinks";
import { WordsProgress } from "@/components/words/WordsProgress";
import { SITE_NAME, SITE_ORIGIN } from "@/lib/brand";
import { chapterPath, chapters, termPath, termSetId } from "@/lib/words";

// 題名は検索結果で切れないよう短く（全角で約30字。後ろに「｜高校生物 演習」が付く）
const TITLE = `生物基礎の用語一覧（${TERMS.length}語）と4択クイズ`;
const DESCRIPTION = `共通テスト・定期テストで出る生物基礎の用語${TERMS.length}語を、授業の章ごとに。意味と例・まちがえやすい用語を読み、カードと4択クイズで覚えられます。登録なし・無料。`;

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/words" },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", url: "/words", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/** 用語の入口のページ */
export default function WordsPage() {
  const list = chapters();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": `${SITE_ORIGIN}/words#terms`,
    name: "生物基礎の用語",
    url: `${SITE_ORIGIN}/words`,
    inLanguage: "ja",
    hasPart: list.map((c) => ({ "@type": "DefinedTermSet", "@id": termSetId(c.id), name: `第${c.id}章「${c.name}」の用語`, url: `${SITE_ORIGIN}${chapterPath(c.id)}` })),
  };
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "用語", href: "/words" }]} />
      <PageHeader
        title="生物基礎の用語"
        description={`授業の第1章〜第6章で覚える${TERMS.length}語です。カードで意味を思い出し、4択クイズで確かめましょう。覚えていない用語ほど早く、覚えた用語は間をあけて、また出てきます。`}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/words/cards" size="lg">
            カードで覚える
          </LinkButton>
          <LinkButton href="/words/quiz" size="lg" variant="secondary">
            4択クイズで確かめる
          </LinkButton>
        </div>
      </PageHeader>

      <Card as="section" aria-labelledby="words-progress-title" className="mb-8">
        <h2 id="words-progress-title" className="mb-2 font-bold text-navy">
          この端末での記録
        </h2>
        <WordsProgress chapters={list.map((c) => ({ id: c.id, name: c.name, slugs: c.lectures.flatMap((l) => l.terms.map((t) => t.slug)) }))} />
      </Card>

      <div className="space-y-8" data-testid="words-index">
        {list.map((c) => (
          <section key={c.id} aria-labelledby={`words-ch-${c.id}`}>
            <h2 id={`words-ch-${c.id}`} className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-lg font-bold text-navy">
              <span>
                第{c.id}章 {c.name}
              </span>
              <Link href={chapterPath(c.id)} className={`${LINK_CLASS} text-sm font-normal`}>
                {c.count}語の意味を一覧で見る
              </Link>
            </h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {c.lectures.flatMap((l) => l.terms).map((t) => (
                <li key={t.slug}>
                  <Link href={termPath(t.slug)} className={`${LINK_CLASS} inline-flex min-h-9 items-center`}>
                    {t.term}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm text-sub">
        用語の意味は、授業資料（生物基礎の第1〜6章のスライド）に書いてあることだけで作り、用語ごとに出典のスライドを載せています。
        覚え方のこつは、記事「
        <Link href="/articles/kiso-word-memorize" className={LINK_CLASS}>
          生物基礎の用語の覚え方
        </Link>
        」にまとめています。
      </p>
    </main>
  );
}
