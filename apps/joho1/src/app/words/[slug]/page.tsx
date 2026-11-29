/*
  ================================================================
  /words/[slug]：用語1つのページ（「○○とは」）
  ================================================================
  用語・読み・意味・例・まちがえやすい点・まちがえやすい用語との違い・関係する論点とその練習・関係する用語・出典を出します。
  「共通テスト 情報Ⅰ ○○とは」と検索した人が、そのまま意味を読め、練習へ進めるようにするページです。

  ■ 静的なページ
    generateStaticParams で、すべての用語のページをビルドのときに作ります（だれが見ても同じ内容のため）。
    [slug] は URL の一部を受け取る「動的ルート」で、Next.js 16 では params は Promise です。
    generateStaticParams があるので、回のページ（/sets/[setId]）と同じく、params を <Suspense> で囲まずに読みます
    （ビルドのときに中身まで入った HTML ができる。以前は囲んでいて、中身が後から差し替わるときに画面がずれていた〈CLS〉）。
    知らない slug は 404 にします。

  ■ 構造化データ
    DefinedTerm（用語。用語集の @id を指す）・BreadcrumbList（パンくず。部品 Breadcrumbs が出す）・FAQPage（ページの下の質問）。
    どれも画面に出している文と同じ中身です（src/lib/seo.ts）。
*/

import Link from "next/link";
import { notFound } from "next/navigation";

import { areaName, findTopic } from "@study-shiken/joho1-core/topics";
import { findWord, relatedWords, WORDS, type Word } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { WordStatus } from "@/components/words/WordStatus";
import { definedTermJsonLd, faqJsonLd, fitTitle, pageMetadata } from "@/lib/seo";
import { hasTopicPage, practiceSetsFor } from "@/lib/topic-pages";

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 検索結果の説明の文（用語ごとに違う文にする。どのページも同じ説明だと、検索エンジンが同じ中身のページとみなしやすいため）。
 *
 * @param w 用語
 * @returns 説明の文（だいたい120字まで）
 */
function describe(w: Word): string {
  const head = `共通テスト「情報Ⅰ」の用語「${w.term}」の意味：${w.meaning}`;
  const tail = "例とまちがえやすい用語、関係する論点の練習も。";
  return head.length + tail.length <= 120 ? head + tail : head;
}

/**
 * ページの下の「よくある質問」（画面と FAQPage の構造化データを、この1つの並びから作る）。
 * 1問めは「○○とは？」、2問め以降は、まちがえやすい用語との違い。
 *
 * @param w 用語
 * @returns 質問と答えの並び
 */
function faqOf(w: Word): { q: string; a: string }[] {
  const items = [{ q: `「${w.term}」とは何ですか？`, a: `${w.meaning}${w.example ? `例：${w.example}` : ""}` }];
  for (const s of w.confusables.slice(0, 2)) {
    const c = findWord(s);
    if (c) items.push({ q: `「${w.term}」と「${c.term}」の違いは？`, a: `「${w.term}」は，${w.meaning}「${c.term}」は，${c.meaning}` });
  }
  return items;
}

/**
 * 用語ごとの題名・説明・正規の URL・SNS のカード（画像は同じ場所の opengraph-image.tsx が作る）。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/words/[slug]">) {
  const { slug } = await params;
  const w = findWord(slug);
  // 知らない用語は 404 の画面になる。念のため、検索に載せない印も付ける
  if (!w) return { title: "見つかりません", robots: { index: false, follow: false } };
  // 題名は「○○とは？意味と例（情報Ⅰ）」。「○○とは」で検索する人に合わせ、用語の名前をいちばん前に置く
  return pageMetadata({ title: fitTitle("", w.term, "とは？意味と例（情報Ⅰ）"), description: describe(w), path: `/words/${w.slug}` });
}

/*
  ensureStatic = "navigation" ＝ 中身まで丸ごと静的に作る指定。知らない slug のときに、本当の 404 を返すため
  （くわしくは、回のページ src/app/sets/[setId]/page.tsx の同じ指定の説明）。
*/
export const ensureStatic = "navigation";
/* 開発サーバーの「params を <Suspense> の外で読んでいる」確かめを止める指定（理由は src/app/sets/[setId]/page.tsx の instant の説明） */
export const instant = false;

/** ビルドのときに作るページ（すべての用語） */
export function generateStaticParams() {
  return WORDS.map((w) => ({ slug: w.slug }));
}

/**
 * 用語のページ（外枠）。URL の値を読んで、中身は WordBody が作る。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export default async function WordPage({ params }: PageProps<"/words/[slug]">) {
  const { slug } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <WordBody slug={slug} />
    </main>
  );
}

/**
 * 用語のページの中身。
 *
 * @param props.slug URL の [slug] の文字（知らない用語なら 404）
 */
function WordBody({ slug }: { slug: string }) {
  const w = findWord(slug);
  if (!w) notFound();
  const main = findTopic(w.topics[0] ?? "");
  const confusables = w.confusables.map(findWord).filter((x): x is Word => x !== undefined);
  const related = relatedWords(w.slug).filter((x) => !w.confusables.includes(x.slug));
  const sets = main ? practiceSetsFor(main.id) : [];
  const faq = faqOf(w);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語集", href: "/words" },
          { name: w.term, href: `/words/${w.slug}` },
        ]}
      />
      <article>
        <PageHeader title={`「${w.term}」とは`}>
          <p className="text-sub">
            読み：{w.reading}
            {w.en && <span className="ml-3">英語：{w.en}</span>}
          </p>
          {main && (
            <p className="mt-1 text-sm text-sub">
              分野 ({main.area}) {areaName(main.area)}
            </p>
          )}
        </PageHeader>

        <div className="space-y-6">
          <Card as="section" aria-labelledby="w-meaning">
            <h2 id="w-meaning" className="mb-2 text-lg font-bold text-navy">
              意味
            </h2>
            <p className="text-lg" data-testid="word-meaning">
              {w.meaning}
            </p>
            <h3 className="mt-4 mb-1 font-bold">例</h3>
            <p>{w.example}</p>
            {w.pitfall && (
              <>
                <h3 className="mt-4 mb-1 font-bold">まちがえやすい点</h3>
                <p>{w.pitfall}</p>
              </>
            )}
            <WordStatus slug={w.slug} />
          </Card>

          {confusables.length > 0 && (
            <Card as="section" aria-labelledby="w-conf">
              <h2 id="w-conf" className="mb-2 text-lg font-bold text-navy">
                まちがえやすい用語との違い
              </h2>
              <dl className="space-y-3">
                {confusables.map((c) => (
                  <div key={c.slug}>
                    <dt>
                      <Link href={`/words/${c.slug}`} className={`${LINK} font-bold`}>
                        {c.term}
                      </Link>
                    </dt>
                    <dd className="mt-0.5 text-sm">{c.meaning}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}

          <Card as="section" aria-labelledby="w-topic">
            <h2 id="w-topic" className="mb-2 text-lg font-bold text-navy">
              関係する論点と練習
            </h2>
            <ul className="mb-3 list-disc space-y-1 pl-5">
              {w.topics.map((t) => (
                <li key={t}>
                  {hasTopicPage(t) ? (
                    <Link href={`/topics/${t}`} className={LINK}>
                      {t} {findTopic(t)?.name}
                    </Link>
                  ) : (
                    `${t} ${findTopic(t)?.name ?? ""}`
                  )}
                </li>
              ))}
            </ul>
            {sets.length > 0 && (
              <>
                <h3 className="mb-2 font-bold">この論点の練習問題</h3>
                <SetList sets={sets} testId="word-practice-sets" />
              </>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <LinkButton href={`/words/cards?topic=${w.topics[0]}`} className="min-h-12">
                この論点の用語をカードで覚える
              </LinkButton>
              <LinkButton href={`/words/quiz?topic=${w.topics[0]}`} variant="secondary" className="min-h-12">
                4択で確かめる
              </LinkButton>
            </div>
          </Card>

          {related.length > 0 && (
            <section aria-labelledby="w-related">
              <h2 id="w-related" className="mb-2 text-lg font-bold text-navy">
                関係する用語
              </h2>
              <ul className="flex flex-wrap gap-2" data-testid="related-words">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/words/${r.slug}`} className="inline-flex min-h-11 items-center rounded-md border border-line bg-paper px-3 font-bold text-navy hover:border-navy">
                      {r.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="w-faq">
            <h2 id="w-faq" className="mb-2 text-lg font-bold text-navy">
              よくある質問
            </h2>
            <div className="space-y-3">
              {faq.map((f) => (
                <Card key={f.q}>
                  <h3 className="font-bold">{f.q}</h3>
                  <p className="mt-1 text-sm">{f.a}</p>
                </Card>
              ))}
            </div>
          </section>

          <section aria-labelledby="w-sources" className="text-sm">
            <h2 id="w-sources" className="mb-1 font-bold text-navy">
              出典（意味を確かめた資料）
            </h2>
            <ul className="list-disc space-y-1 pl-5" data-testid="word-sources">
              {w.sources.map((s) => (
                <li key={s.url + (s.page ?? "")}>
                  <a href={s.url} className={LINK} rel="noopener noreferrer" target="_blank">
                    {s.title}
                  </a>
                  {s.page && `（${s.page}）`}（{s.checked} 確認）
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-sub">意味の文は、資料の中身を確かめたうえで、このサイトの言葉で短く書いたものです。</p>
          </section>
        </div>
      </article>

      <p className="mt-8">
        <Link href="/words" className={LINK}>
          用語集の一覧へ戻る
        </Link>
      </p>

      <JsonLd data={definedTermJsonLd(w)} />
      <JsonLd data={faqJsonLd(faq)} />
    </>
  );
}
