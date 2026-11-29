/*
  ================================================================
  /topics/[id]：論点1つのページ（例：/topics/P01「配列と添字」）
  ================================================================
  論点の名前・分野・重要度の順位、その論点の用語（意味つき）、その論点の練習の回、用語を覚える画面への入口を出します。
  YouTube の30秒ショートと同じ論点の ID（P01 など）なので、動画からこのページへ案内することもできます（docs/spec/12-joho1.md 11章）。

  ページを作るのは、用語か練習の回がある論点だけです（src/lib/topic-pages.ts）。それ以外の ID は 404 にします。
  [id] の値の読み方・<Suspense> の理由は、回のページ（/sets/[setId]）と同じです。
*/

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { areaName, findTopic } from "@study-shiken/joho1-core/topics";
import { wordsForTopic } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { pageMetadata } from "@/lib/seo";
import { hasTopicPage, practiceSetsFor, shortTopicName, topicsWithPage } from "@/lib/topic-pages";

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 論点ごとの題名・説明・正規の URL（画像は同じ場所の opengraph-image.tsx）。
 *
 * @param props.params URL の [id] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/topics/[id]">) {
  const { id } = await params;
  const t = findTopic(id);
  if (!t || !hasTopicPage(id)) return {};
  const n = wordsForTopic(id).length;
  return pageMetadata({
    title: `${shortTopicName(t.name)}（${t.id}）の用語と練習`,
    description: `共通テスト「情報Ⅰ」の論点 ${t.id}「${t.name}」。覚えたい用語${n}語の意味と、この論点の練習問題。登録なしで解けます。`.slice(0, 120),
    path: `/topics/${t.id}`,
  });
}

/** ビルドのときに作るページ（ページのあるすべての論点） */
export function generateStaticParams() {
  return topicsWithPage().map((t) => ({ id: t.id }));
}

/**
 * 論点のページ（外枠）。
 *
 * @param props.params URL の [id] の値（Promise）
 */
export default function TopicPage({ params }: PageProps<"/topics/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ id }) => (
          <TopicBody id={id} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 論点のページの中身。
 *
 * @param props.id URL の [id] の文字
 */
function TopicBody({ id }: { id: string }) {
  const t = findTopic(id);
  if (!t || !hasTopicPage(id)) notFound();
  const main = wordsForTopic(id, true);
  const also = wordsForTopic(id).filter((w) => !main.includes(w));
  const sets = practiceSetsFor(id);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "論点", href: "/topics" },
          { name: `${t.id} ${shortTopicName(t.name)}`, href: `/topics/${t.id}` },
        ]}
      />
      <PageHeader title={`${t.id}　${t.name}`}>
        <p className="text-sm text-sub">
          分野 ({t.area}) {areaName(t.area)}
          {t.rank !== null && <span className="ml-2">・このサイトの重要度の順位 {t.rank}位（90論点中）</span>}
        </p>
      </PageHeader>

      <div className="space-y-6">
        {main.length + also.length > 0 && (
          <Card as="section" aria-labelledby="t-words">
            <h2 id="t-words" className="mb-3 text-lg font-bold text-navy">
              この論点の用語
            </h2>
            <dl className="space-y-3" data-testid="topic-words">
              {[...main, ...also].map((w) => (
                <div key={w.slug}>
                  <dt>
                    <Link href={`/words/${w.slug}`} className={`${LINK} font-bold`}>
                      {w.term}
                    </Link>
                    <span className="ml-2 text-xs text-sub">{w.reading}</span>
                  </dt>
                  <dd className="mt-0.5 text-sm">{w.meaning}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <LinkButton href={`/words/cards?topic=${t.id}`} className="min-h-12">
                この論点の用語をカードで覚える
              </LinkButton>
              <LinkButton href={`/words/quiz?topic=${t.id}`} variant="secondary" className="min-h-12">
                4択で確かめる
              </LinkButton>
            </div>
          </Card>
        )}

        <section aria-labelledby="t-sets">
          <h2 id="t-sets" className="mb-3 text-lg font-bold text-navy">
            この論点の練習問題
          </h2>
          {sets.length > 0 ? (
            <SetList sets={sets} testId="topic-page-sets" />
          ) : (
            <p className="text-sm">
              この論点だけの練習の回は準備中です。
              <Link href="/mock" className={LINK}>
                模擬試験
              </Link>
              や
              <Link href="/practice" className={LINK}>
                ほかの論点の練習
              </Link>
              を解いてみてください。
            </p>
          )}
        </section>

        <p className="text-xs text-sub">
          論点の分け方と重要度の順位は、このサイトの運営者が、これまでの試験の傾向と学習指導要領をもとに決めたものです（公式のものではありません）。
        </p>
        <p>
          <Link href="/topics" className={LINK}>
            論点の一覧へ戻る
          </Link>
        </p>
      </div>
    </>
  );
}
