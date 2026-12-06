/*
  ================================================================
  /glossary：情報処理安全確保支援士の用語集（分類ごとの一覧と、絞り込みの欄。2026-12-06）
  ================================================================
  開発者の依頼「出てくる用語（暗号化の方式、認証方式など）の詳細な解説ページを別で作成してリンクで見られるようにして下さい。
  用語集的な使い方ができるように」の、入口のページです。1語ずつの詳しい解説は /glossary/<slug>（[slug]/page.tsx）。

  ■ 中身
    - 分類（暗号・認証と認可・ネットワーク…）ごとに、語と一文の説明（summary）を並べる
    - 上の欄に文字を入れると、合う語だけが残る（ブラウザの中だけ。src/components/glossary/GlossaryIndex.tsx）
    - 分類の見出しへの目次（ページの中のリンク）
  ■ 構造化データ
    DefinedTermSet（「この用語集と、その中の語」。中にすべての DefinedTerm を入れる）と BreadcrumbList（パンくず）。
  ■ 静的なページ
    だれが見ても同じ中身なので、ビルドのときに HTML にします（データは src/lib/glossary.ts がビルドのときに取り込んだもの）。
    一覧の部品はブラウザ用（"use client"）ですが、サーバーでも1回描かれるので、すべての語が最初の HTML に入ります（検索エンジンが読める）。
*/

import { PageHeader } from "@study-shiken/ui/Card";
import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GlossaryIndex, type GlossaryIndexGroup } from "@/components/glossary/GlossaryIndex";
import { JsonLd } from "@/components/JsonLd";
import { definedTermSetJsonLd, GLOSSARY, GLOSSARY_PATH, glossaryByCategory } from "@/lib/glossary";
import { sitePageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の sitePageMetadata）
export const metadata = sitePageMetadata({
  title: "情報処理安全確保支援士の用語集（暗号・認証・ネットワーク）",
  description: `情報処理安全確保支援士試験の科目A-2 に出てくる用語 ${GLOSSARY.length} 語を、暗号・認証・ネットワーク・Web・攻撃・法令などの分類ごとに、図と表でやさしく解説します。`,
  path: GLOSSARY_PATH,
});

/** リンクの見た目（記事の一覧と同じ） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 用語集の一覧のページ */
export default function GlossaryPage() {
  // ブラウザ用の一覧の部品に渡すのは、一覧に出すものだけ（解説の本文〈body〉や出典は渡さない＝ブラウザに送る量を小さくする）
  const groups: GlossaryIndexGroup[] = glossaryByCategory().map((g) => ({
    id: g.category.id,
    name: g.category.name,
    items: g.entries.map((e) => ({ slug: e.slug, term: e.term, reading: e.reading, en: e.en, aliases: e.aliases, summary: e.summary })),
  }));

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <JsonLd data={definedTermSetJsonLd()} />
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "用語集", href: GLOSSARY_PATH }]} />
      <PageHeader
        title={
          <>
            {/* 見た目を短く保つため、試験の名前は h1 の中の小さい行にする（記事の一覧と同じ） */}
            <span className="block text-sm font-normal text-sub">情報処理安全確保支援士試験 科目A-2</span>
            用語集
          </>
        }
        description="問題の解説に出てくる用語を、しくみ・図・取りちがえやすい点に分けて解説します。解説の中の下線の付いた用語からも、このページの説明を開けます。"
      />

      {/* 絞り込みの欄・分類の目次・分類ごとの一覧（絞り込みの欄を先に置く。スマホで、開いてすぐ文字を入れられるように） */}
      <GlossaryIndex groups={groups} />

      <p className="mt-10 text-sm text-sub">
        説明は、IPA・NIST・RFC などの一次資料をもとに、このサイトがまとめたものです（各用語のページの下に出典があります）。
        問題を解いて確かめるなら、
        <Link href="/practice" className={LINK_CLASS}>
          分野別の練習
        </Link>
        へ。
      </p>
    </main>
  );
}
