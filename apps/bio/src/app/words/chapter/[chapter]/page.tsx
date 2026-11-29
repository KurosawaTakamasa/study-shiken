/*
  ================================================================
  /words/chapter/[chapter]：章ごとの用語の一覧（授業資料の第1〜6章）
  ================================================================
  章の用語を、授業のレクチャーごとに、意味と一緒に並べます。各用語のページへのリンク・覚える画面・章別の練習への案内を置きます。
  レクチャーの見出しには id（例 lec-1-4）を付け、結果の画面の解説から「このレクチャーの用語」へ直接飛べるようにしています。

  構造化データは DefinedTermSet（用語集）。中の用語（DefinedTerm）の @id は用語のページと同じにして、同じ用語だと伝えます。
  params を <Suspense> で囲まずに読む理由は、回のページ（src/app/sets/[setId]/page.tsx）と同じです（表示のずれを起こさないため）。
*/

import Link from "next/link";
import { notFound } from "next/navigation";

import { FIELDS, fieldName } from "@study-shiken/bio-core/fields";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/Card";
import { LINK_CLASS, StudyLinks } from "@/components/words/WordLinks";
import { SITE_NAME } from "@/lib/brand";
import { chapterPath, chapters, clip, definedTermSetJsonLd, lectureAnchor, termPath } from "@/lib/words";

/** URL の章の番号を確かめる（"1"〜"6" だけ。URL はだれでも書き換えられるため） */
function chapterOf(raw: string) {
  return chapters().find((c) => String(c.id) === raw) ?? null;
}

/*
  instant = false ＝ 「このページへの移動は、待つことがあってよい」という指定（Cache Components の確かめの対象から外す。
  node_modules/next/dist/docs の route-segment-config/instant.md）。
  params を <Suspense> で囲まずに読むと、開発サーバーが「移動がすぐに終わらないかもしれない」と警告を出します。
  ただし、知っている値（generateStaticParams に渡したもの）のページはビルドのときに全部作ってあり、
  本番では先読み（prefetch）で中身も届いているので、移動はすぐ終わります。待つのは、知らない値（404 になる URL）のときだけです。
  表示のずれ（CLS）をなくし、本文を最初の HTML に入れること（SEO）を優先して、この指定にしています。
*/
export const instant = false;

/** ビルドのときに作るページ（6つの章） */
export function generateStaticParams() {
  return FIELDS.map((f) => ({ chapter: String(f.id) }));
}

/**
 * 章ごとの題名・説明・正規の URL。
 *
 * @param props.params URL の [chapter] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/words/chapter/[chapter]">) {
  const { chapter } = await params;
  const c = chapterOf(chapter);
  if (!c) return {};
  // 題名は検索結果で切れないよう短く（全角で約30字。後ろに「｜高校生物 演習」が付く）
  const title = `生物基礎 第${c.id}章「${c.name}」の用語${c.count}語`;
  const description = clip(
    `生物基礎の第${c.id}章「${c.name}」で覚える${c.count}語の意味を、授業のレクチャーごとにまとめました。${c.lectures
      .flatMap((l) => l.terms.slice(0, 2).map((t) => t.term))
      .join("・")}など。カードと4択クイズで覚えられます。`,
  );
  return {
    title,
    description,
    alternates: { canonical: chapterPath(c.id) },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", url: chapterPath(c.id), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * 章の用語の一覧のページ（外枠）。
 *
 * @param props.params URL の [chapter] の値（Promise）
 */
export default async function ChapterWordsPage({ params }: PageProps<"/words/chapter/[chapter]">) {
  const { chapter } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <ChapterBody raw={chapter} />
    </main>
  );
}

/**
 * 章の用語の一覧の中身。
 *
 * @param props.raw URL の [chapter] の文字
 */
function ChapterBody({ raw }: { raw: string }) {
  const c = chapterOf(raw);
  if (!c) notFound();
  const others = FIELDS.filter((f) => f.id !== c.id);
  return (
    <>
      <JsonLd data={definedTermSetJsonLd(c.id)} />
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語", href: "/words" },
          { name: `第${c.id}章 ${c.name}`, href: chapterPath(c.id) },
        ]}
      />
      <PageHeader
        title={`第${c.id}章「${c.name}」の用語`}
        description={`生物基礎の第${c.id}章で覚える${c.count}語です。授業のレクチャーごとに並べています。用語を押すと、くわしい説明・例・まちがえやすい用語が読めます。`}
      />

      <div className="mb-8">
        <StudyLinks field={c.id} />
      </div>

      <div className="space-y-8" data-testid="chapter-terms">
        {c.lectures.map((l) => (
          <section key={l.lec} aria-labelledby={lectureAnchor(l.lec)} className="scroll-mt-4">
            <h2 id={lectureAnchor(l.lec)} className="mb-3 border-b border-line pb-1 text-lg font-bold text-navy">
              レクチャー {l.lec}「{l.name}」
            </h2>
            {/* dl ＝ 「用語（dt）と、その意味（dd）」の組の一覧を表す HTML の要素 */}
            <dl className="space-y-3">
              {l.terms.map((t) => (
                <div key={t.slug} className="rounded-md border border-line bg-paper p-3">
                  <dt className="font-bold">
                    <Link href={termPath(t.slug)} className={LINK_CLASS}>
                      {t.term}
                    </Link>
                    <span className="ml-2 text-xs font-normal text-sub">{t.reading}</span>
                  </dt>
                  <dd className="mt-1 text-sm">{t.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <nav aria-label="ほかの章の用語" className="mt-10">
        <h2 className="mb-2 font-bold text-navy">ほかの章の用語</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {others.map((f) => (
            <li key={f.id}>
              <Link href={chapterPath(f.id)} className={LINK_CLASS}>
                第{f.id}章 {fieldName(f.id)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
