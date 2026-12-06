/*
  分野別の練習の回の一覧（/practice）。中身は共有の部品（packages/cert-ui/src/pages/SetLists.tsx）。

  ■ このファイルで足したもの（2026-12-06 の SEO の確かめ。共有の部品は別の担当も使うので変えず、部品の外に並べる）
    1. 分野ごとの解説記事への案内（「分野1 → 暗号・認証・PKI の記事」のように、分野の番号から記事を選ぶ）。
       記事の relatedDomains（src/lib/articles.ts）にその分野の番号が入っている記事を、分野の順に並べます。
       「分野 → 記事 → 練習の回」と行き来できると、利用者にも検索エンジンにも、ページどうしの関係が伝わるためです。
    2. パンくずの構造化データ（BreadcrumbList。src/app/mock/page.tsx と同じ理由）。
*/

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { practiceMetadata, PracticeListPage } from "@study-shiken/cert-ui/pages/SetLists";
import { Card } from "@study-shiken/ui/Card";
import Link from "next/link";

import { breadcrumbJsonLd } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ARTICLES } from "@/lib/articles";
import { SETS } from "@/lib/sets";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = practiceMetadata(SITE, SHORT_EXAM_NAME);

/**
 * 分野ごとに、その分野を扱う記事を集める（記事のない分野は入れない）。
 *
 * @returns 分野（番号と名前）と、その分野の記事の並び（分野の番号の順）
 */
function articlesByDomain() {
  return getExamSpec(SITE.exam)
    .domains.map((d) => ({ domain: d, articles: ARTICLES.filter((a) => a.relatedDomains?.includes(d.id)) }))
    .filter((g) => g.articles.length > 0);
}

/** 分野別の練習の回の一覧のページ */
export default function PracticeIndexPage() {
  const groups = articlesByDomain();
  return (
    <>
      <PracticeListPage site={SITE} sets={SETS} />
      {groups.length > 0 && (
        <aside aria-labelledby="practice-articles" className="mx-auto w-full max-w-4xl px-4 pb-10">
          <h2 id="practice-articles" className="section-title mb-3">
            分野ごとの解説記事
          </h2>
          <Card>
            <ul className="space-y-3" data-testid="practice-articles">
              {groups.map(({ domain, articles }) => (
                <li key={domain.id}>
                  <p className="text-sm text-sub">
                    分野{domain.id}　{domain.name}
                  </p>
                  <ul className="list-disc pl-6">
                    {articles.map((a) => (
                      <li key={a.slug}>
                        <Link href={`/articles/${a.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                          {a.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      )}
      {/* 検索エンジン向けのパンくずの構造化データ（画面には出ない） */}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "トップ", href: "/" },
          { name: "分野別の練習", href: "/practice" },
        ])}
      />
    </>
  );
}
