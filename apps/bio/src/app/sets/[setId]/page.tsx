/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・章別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/bio-kiso-mock-01 の「bio-kiso-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> の中で読む理由（apps/aif と同じ）
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（node_modules/next/dist/docs の dynamic-routes.md）。

  generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
*/

import { fieldName, LECTURES } from "@study-shiken/bio-core/fields";
import { TERMS } from "@study-shiken/bio-core/terms";
import Link from "next/link";
import { setQuestionIds, type BioSet } from "@study-shiken/bio-core/sets";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamRunner } from "@/components/ExamRunner";
import { PageHeader } from "@/components/ui/Card";
import { findSet, loadBody, loadSets } from "@/lib/questions.server";

/**
 * 回の説明の文（画面の見出しの下と、検索結果の説明に使う）。回ごとに違う文にする。
 *
 * @param set 回
 * @returns 説明の文
 */
function describe(set: BioSet): string {
  if (set.mode === "mock")
    return set.preview
      ? `確認前の問題で組んだ、模擬試験の見本です（本番の形〈3大問・各 A・B・50点〉ではありません）。解答番号 ${set.markCount}個・${set.maxPoints}点満点。${set.minutes}分が目安。`
      : `共通テスト「生物基礎」の形の模擬試験です。3つの大問に A・B の中問があり、解答番号 ${set.markCount}個・${set.maxPoints}点満点。${set.minutes}分が目安。全問に解説つき。`;
  return `高校生物（生物基礎）の${set.title}。解答番号 ${set.markCount}個を、時間の制限なしで解けます。全問に解説つき。`;
}

/**
 * この回で出るテーマ（問題文のファイルの topic だけを読む。正解・解説は含まない）。
 *
 * @param set 回
 */
function topicsOf(set: BioSet): { id: string; field: number; lec: string; topic: string }[] {
  return setQuestionIds(set).map((id) => {
    const b = loadBody(id);
    return { id, field: b.field, lec: b.lec, topic: b.topic };
  });
}

/**
 * 回ごとの題名と正規の URL。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  const set = findSet(setId);
  if (!set) return {};
  return { title: set.title, description: describe(set), alternates: { canonical: `/sets/${set.id}` } };
}

/** ビルドのときに作るページ（すべての回） */
export function generateStaticParams() {
  return loadSets().map((s) => ({ setId: s.id }));
}

/**
 * 回のページ（外枠）。中身は <Suspense> の中の SetBody が URL の値を読んで作る。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default function SetPage({ params }: PageProps<"/sets/[setId]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ setId }) => (
          <SetBody setId={setId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 回の中身（見出しと、解答の流れ）。
 *
 * @param props.setId URL の [setId] の文字（知らない ID なら 404）
 */
function SetBody({ setId }: { setId: string }) {
  const set = findSet(setId);
  if (!set) notFound();
  const list = set.mode === "mock" ? { name: "模擬試験", href: "/mock" } : { name: "章別の練習", href: "/practice" };
  return (
    <>
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }]} />
      <PageHeader
        title={set.title}
        description={set.mode === "mock" ? `${describe(set)}時間になると、それまでの解答で自動的に提出されます。` : describe(set)}
      />
      <ExamRunner setId={set.id} minutes={set.minutes} startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"} />
      {/*
        この回で出るテーマ。解く前に範囲を知りたい人のためと、ページごとに違う中身を検索エンジンに伝えるため。
        <details> ＝ 押すと開く欄（解いている間に目に入らないよう、最初は閉じておく）
      */}
      <details className="mt-8 rounded-md border border-line bg-paper p-4" data-testid="set-topics">
        <summary className="min-h-11 cursor-pointer font-bold text-navy">この回で出るテーマ</summary>
        <ul className="mt-3 list-disc space-y-0.5 pl-5 text-sm">
          {topicsOf(set).map((t) => (
            <li key={t.id}>
              {fieldName(t.field)}：{t.topic}
            </li>
          ))}
        </ul>
      </details>
      {/*
        この回に関係する用語（2026-11-29）。回の問題のレクチャーの用語の一覧へのリンク。
        解く前に用語を確かめたい人のためと、回のページと用語のページを内部リンクでつなぐため。
        用語の名前だけを出し、問題の正解が分かることは書かない。
      */}
      <RelatedWords lecs={[...new Set(topicsOf(set).map((t) => t.lec))]} />
    </>
  );
}

/**
 * この回のレクチャーの用語へのリンク。
 *
 * @param props.lecs この回の問題のレクチャーの番号（重なりなし）
 */
function RelatedWords({ lecs }: { lecs: string[] }) {
  const groups = lecs
    .filter((lec) => LECTURES[lec])
    .map((lec) => ({ lec, terms: TERMS.filter((t) => t.lec === lec) }))
    .filter((g) => g.terms.length > 0);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="set-words" className="mt-6 rounded-md border border-line bg-paper p-4" data-testid="set-words">
      <h2 id="set-words" className="font-bold text-navy">
        この回に関係する用語
      </h2>
      <ul className="mt-2 space-y-2 text-sm">
        {groups.map((g) => (
          <li key={g.lec}>
            <Link href={`/words/chapter/${g.terms[0].field}#lec-${g.lec}`} className="font-bold text-navy underline underline-offset-4 hover:no-underline">
              レクチャー {g.lec}「{LECTURES[g.lec]}」
            </Link>
            ：
            {g.terms.map((t, i) => (
              <span key={t.slug}>
                {i > 0 && "・"}
                <Link href={`/words/${t.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  {t.term}
                </Link>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
