/*
  模擬試験の回の一覧（/mock）。中身は共有の部品（packages/cert-ui/src/pages/SetLists.tsx）。

  ■ このファイルで足したもの（2026-12-06 の SEO の確かめ。共有の部品は別の担当も使うので変えず、部品の外に並べる）
    1. パンくずの構造化データ（BreadcrumbList）。画面のパンくずは共有の部品が出すが、構造化データは出さないため
       （src/components/Breadcrumbs.tsx の breadcrumbJsonLd。並びは共有の部品のパンくずと同じ）。
    2. 解く前・解いたあとに読む解説記事への案内（勉強の計画・頻出論点・新制度の科目B の記事）。
       一覧から記事へリンクすると、利用者が次に読むものを見つけやすく、検索エンジンにも記事の場所と関係が伝わるため。
*/

import { mockMetadata, MockListPage } from "@study-shiken/cert-ui/pages/SetLists";
import { Card } from "@study-shiken/ui/Card";
import Link from "next/link";

import { breadcrumbJsonLd } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getArticle } from "@/lib/articles";
import { SETS } from "@/lib/sets";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = mockMetadata(SITE, SHORT_EXAM_NAME);

/** 一覧の下に出す記事（名前は src/lib/articles.ts の ARTICLES にあるもの。題名もそこから読む。無い名前ならビルドで気づける） */
const MOCK_ARTICLES = ["sc-a2-study-plan", "sc-a2-topics", "sc-kamoku-b-multiple-choice"] as const;

/** 模擬試験の回の一覧のページ */
export default function MockPage() {
  return (
    <>
      <MockListPage site={SITE} sets={SETS} />
      <aside aria-labelledby="mock-articles" className="mx-auto w-full max-w-4xl px-4 pb-10">
        <h2 id="mock-articles" className="section-title mb-3">
          あわせて読みたい解説記事
        </h2>
        <Card>
          <ul className="list-disc space-y-2 pl-6" data-testid="mock-articles">
            {MOCK_ARTICLES.map((slug) => (
              <li key={slug}>
                <Link href={`/articles/${slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  {getArticle(slug).title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </aside>
      {/* 検索エンジン向けのパンくずの構造化データ（画面には出ない） */}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "トップ", href: "/" },
          { name: "模擬試験", href: "/mock" },
        ])}
      />
    </>
  );
}
