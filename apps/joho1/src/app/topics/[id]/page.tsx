/*
  ================================================================
  /topics/[id]：論点1つのページ（例：/topics/P01「配列と添字」）
  ================================================================
  論点の名前・分野・重要度の順位、その論点の用語（意味つき）、その論点の練習の回、用語を覚える画面への入口を出します。
  YouTube の30秒ショートと同じ論点の ID（P01 など）なので、動画からこのページへ案内することもできます（docs/spec/12-joho1.md 11章）。

  ページを作るのは、用語か練習の回がある論点だけです（src/lib/topic-pages.ts）。それ以外の ID は 404 にします。
  [id] の値の読み方と、<Suspense> で囲まない理由は、回のページ（/sets/[setId]）と同じです
  （generateStaticParams があるので、ビルドのときに中身まで入った HTML ができる。表示がずれず、知らない ID は 404 を返す）。
*/

import Link from "next/link";
import { notFound } from "next/navigation";

import { areaName, findTopic } from "@study-shiken/joho1-core/topics";
import { wordsForTopic } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { fitTitle, pageMetadata } from "@/lib/seo";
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
  // ページのない論点は 404 の画面になる。念のため、検索に載せない印も付ける
  if (!t || !hasTopicPage(id)) return { title: "見つかりません", robots: { index: false, follow: false } };
  const n = wordsForTopic(id).length;
  return pageMetadata({
    // 題名は「情報Ⅰ」と論点の名前を前に。ID（P01 など）は検索されないので題名に入れない（見出しとパンくずには出す）。
    // 長い論点の名前は、検索結果の幅に収まるよう後ろを削る（src/lib/seo.ts の fitTitle）
    title: fitTitle("情報Ⅰ ", shortTopicName(t.name), "の用語と練習問題"),
    description: `共通テスト「情報Ⅰ」の論点 ${t.id}「${t.name}」。覚えたい用語${n}語の意味と、この論点の練習問題。登録なしで解けます。`.slice(0, 120),
    path: `/topics/${t.id}`,
  });
}

/*
  ensureStatic = "navigation" ＝ 中身まで丸ごと静的に作る指定。知らない ID のときに、本当の 404 を返すため
  （くわしくは、回のページ src/app/sets/[setId]/page.tsx の同じ指定の説明）。
*/
export const ensureStatic = "navigation";
/* 開発サーバーの「params を <Suspense> の外で読んでいる」確かめを止める指定（理由は src/app/sets/[setId]/page.tsx の instant の説明） */
export const instant = false;

/** ビルドのときに作るページ（ページのあるすべての論点） */
export function generateStaticParams() {
  return topicsWithPage().map((t) => ({ id: t.id }));
}

/**
 * 論点のページ（外枠）。URL の値を読んで、中身は TopicBody が作る。
 *
 * @param props.params URL の [id] の値（Promise）
 */
export default async function TopicPage({ params }: PageProps<"/topics/[id]">) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <TopicBody id={id} />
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
