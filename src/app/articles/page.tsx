/*
  ================================================================
  /articles：解説記事の一覧
  ================================================================
  科目Bについての解説記事を並べるページです。記事の題名と説明は src/lib/articles.ts から読みます
  （記事を足すときは、そちらの一覧に1件足す）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。
*/

import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { publicPage } from "@/lib/seo";

/*
  一覧の説明の文。検索結果に出る説明（meta description）と、ページの見出しの下の説明の両方に使う。
  1つの定数にしておくのは、記事を足したときに片方だけ直し忘れて、2つの文が食い違わないようにするため。
  記事の話題（形式・合格点・過去問・勉強法・勉強時間・擬似言語・トレース・探索・整列・再帰・スタックとキューと連結リスト・
  クラス・木とグラフ・アルゴリズム・情報セキュリティ・時間配分）を並べ、検索結果で切れにくい長さ（80〜120字）にしている。記事を足したら、ここに話題を足すか見直す。
  2026-11-21 に過去問と勉強時間の2つを足したとき、120字に収めるために「トレースのやり方」「問題の解き方」を短くした（112字）。
  同じ日に再帰とスタック・キュー・連結リストの2つを足したとき、「過去問（公開問題）」を「過去問」に、
  「擬似言語の読み方」を「擬似言語」に短くした（src/lib/articles.test.ts で 120 字以内かを確かめている）。
  さらに同じ日にクラスと木・グラフの2つを足したとき、「試験の形式」を「形式」、「情報セキュリティ」を「セキュリティ」、
  「IPA の公式資料」を「IPA の資料」に、「解説記事の一覧です」を「解説記事です」に短くした（120字）。
  2026-11-24 に探索と整列の2本を足したとき、「探索・整列」を入れ、「、IPA の資料をもとに」を外した（今は114字。
  資料の出典は、記事ごとの末尾に載せている）。
  2026-11-28 に CBT 休止の記事を足したとき、「形式と合格点、過去問、」を「形式・合格点・過去問、」にして「、CBT休止」を足した（120字）。
*/
const ARTICLES_DESCRIPTION =
  "基本情報技術者試験 科目Bの解説記事です。形式・合格点・過去問、勉強法と勉強時間、擬似言語、トレース、探索・整列、再帰、スタック・キュー・連結リスト、クラス、木・グラフ、アルゴリズムとセキュリティの解き方、時間配分、CBT休止を説明します。";

// 題名・説明・正規の URL（src/lib/seo.ts）
export const metadata = publicPage("/articles", "科目Bの解説記事", ARTICLES_DESCRIPTION);

/** 解説記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "解説記事", href: "/articles" },
        ]}
      />
      <PageHeader
        title="科目Bの解説記事"
        description={ARTICLES_DESCRIPTION}
      />
      <ul className="space-y-4">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Card as="article">
              <h2 className="text-lg font-bold">
                <Link
                  href={`/articles/${a.slug}`}
                  className="text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                >
                  {a.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm">{a.description}</p>
              <p className="mt-2 text-xs text-sub">
                更新日：<time dateTime={a.updated}>{formatArticleDate(a.updated)}</time>
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}
