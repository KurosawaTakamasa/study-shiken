/*
  ================================================================
  /topics：論点の一覧（指導要領の4つの分野ごと、重要度の順）
  ================================================================
  ページのある論点（用語か練習の回がある論点。src/lib/topic-pages.ts）は、論点のページへリンクします。
  まだページのない論点も、学ぶ範囲が分かるように名前だけ出します。
  だれが見ても同じ内容なので、サーバーコンポーネント（静的なページ）です。
*/

import Link from "next/link";

import { AREAS, TOPICS } from "@study-shiken/joho1-core/topics";
import { wordsForTopic } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { pageMetadata } from "@/lib/seo";
import { practiceSetsFor, topicsWithPage } from "@/lib/topic-pages";

export const metadata = pageMetadata({
  title: "情報Ⅰの論点一覧（分野別・重要度順）",
  description: "共通テスト「情報Ⅰ」の論点（配列と添字・箱ひげ図・情報セキュリティなど）を、指導要領の4つの分野ごとに重要度の順に並べました。論点ごとの用語と練習問題へ進めます。",
  path: "/topics",
  withImage: true,
});

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 論点の一覧のページ */
export default function TopicsPage() {
  const withPage = new Set(topicsWithPage().map((t) => t.id));
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "論点", href: "/topics" }]} />
      <PageHeader
        title="論点の一覧"
        description="共通テスト「情報Ⅰ」で問われる論点を、分野ごとに重要度の順に並べました。論点の名前から、その論点の用語と練習問題へ進めます。"
      />
      <div className="space-y-8" data-testid="topic-list">
        {AREAS.map((a) => (
          <section key={a.id} aria-labelledby={`ta-${a.id}`}>
            <h2 id={`ta-${a.id}`} className="mb-3 text-lg font-bold text-navy">
              ({a.id}) {a.name}
            </h2>
            <Card>
              <ul className="space-y-2">
                {TOPICS.filter((t) => t.area === a.id).map((t) => {
                  const nWords = wordsForTopic(t.id).length;
                  const nSets = practiceSetsFor(t.id).length;
                  return (
                    <li key={t.id} className="text-sm">
                      {withPage.has(t.id) ? (
                        <Link href={`/topics/${t.id}`} className={`${LINK} font-bold`}>
                          {t.id} {t.name}
                        </Link>
                      ) : (
                        <span>
                          {t.id} {t.name}
                        </span>
                      )}
                      <span className="ml-2 text-xs text-sub">
                        {nWords > 0 && `用語${nWords}`}
                        {nWords > 0 && nSets > 0 && "・"}
                        {nSets > 0 && `練習${nSets}回`}
                        {nWords + nSets === 0 && "準備中"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        ))}
      </div>
      <p className="mt-6 text-xs text-sub">論点の分け方と順位は、このサイトの運営者が、これまでの試験の傾向と学習指導要領をもとに決めたものです（公式のものではありません）。</p>
    </main>
  );
}
