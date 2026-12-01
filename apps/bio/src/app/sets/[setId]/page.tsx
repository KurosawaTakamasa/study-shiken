/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・章別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/bio-kiso-mock-01 の「bio-kiso-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> で囲まずに読む理由（2026-11-29 の SEO の点検で変えた）
    Cache Components が有効でも、generateStaticParams ですべての回の ID を渡していれば、ビルドのときに
    params の値が分かっているので、ページ全体をそのまま HTML にできます（node_modules/next/dist/docs の dynamic-routes.md の
    「With generateStaticParams」）。以前は <Suspense> で囲んでいたため、最初に「読み込んでいます…」が出てから
    本文に入れ替わり、下のフッターが動いて見えていました（Lighthouse の CLS＝表示中のずれ が 0.15）。
    囲まずに読むと、最初の HTML から見出し（h1）と本文が出るので、ずれがなくなり、検索エンジンにも本文がすぐ読めます。

  generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
*/

import { fieldName, LECTURES } from "@study-shiken/bio-core/fields";
import { TERMS } from "@study-shiken/bio-core/terms";
import Link from "next/link";
import { setQuestionIds, type BioSet } from "@study-shiken/bio-core/sets";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamRunner } from "@/components/ExamRunner";
import { PageHeader } from "@/components/ui/Card";
import { findSet, loadBody, loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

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
      : `共通テスト「生物基礎」の形の${set.title.replace("生物基礎 ", "")}です。3つの大問に A・B の中問があり、解答番号 ${set.markCount}個・${set.maxPoints}点満点。${set.minutes}分が目安。全問に解説つき。`;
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
 * 次の回（結果画面の「次の回を解く」に使う）。
 * 同じモード（章別の練習なら同じ章）で、番号が今の回より大きいもののうち、いちばん小さい回です
 * （apps/fe/shared/next-set.ts の nextSet と同じ考え方。ID の文字を足し算して作らないのは、存在しない回へのリンクを作らないため）。
 * 見本の回（preview）は勧めない。画面には ID と名前だけを渡す（問題の ID などは送らない）。
 *
 * @param set 今の回
 * @returns 次の回。最後の回なら null
 */
function nextOf(set: BioSet): { id: string; title: string } | null {
  const later = loadSets()
    .filter((s) => !s.preview && s.mode === set.mode && s.chapter === set.chapter && s.number > set.number)
    .sort((a, b) => a.number - b.number);
  return later[0] ? { id: later[0].id, title: later[0].title } : null;
}

/**
 * 章ごとの練習の第1回（結果画面の「いちばん正答率が低かった章の練習」に使う）。ID と名前だけ。
 *
 * @returns 章の番号 → その章の練習の第1回
 */
function practiceByField(): Partial<Record<number, { id: string; title: string }>> {
  const map: Partial<Record<number, { id: string; title: string }>> = {};
  for (const s of loadSets()) {
    if (s.mode === "chapter" && s.chapter && !s.preview && !map[s.chapter]) map[s.chapter] = { id: s.id, title: s.title };
  }
  return map;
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
  /*
    題名の頭に「生物基礎」がない回（章別の練習の「第1章 生物の特徴 練習 第1回」など）は、頭に付ける。
    検索する人は「生物基礎 生物の特徴 問題」のように科目名から探すことが多いためです（画面の見出しはそのまま）。
  */
  const title = set.title.startsWith("生物基礎") ? set.title : `生物基礎 ${set.title}`;
  return pageMetadata({ title, description: describe(set), path: `/sets/${set.id}` });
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

/** ビルドのときに作るページ（すべての回） */
export function generateStaticParams() {
  return loadSets().map((s) => ({ setId: s.id }));
}

/**
 * 回のページ（外枠）。中身は SetBody が作る。
 * async ＝ 中で await（Promise の中身が届くのを待つ）を使う関数の印。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default async function SetPage({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <SetBody setId={setId} />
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
      <ExamRunner
        setId={set.id}
        minutes={set.minutes}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"}
        next={nextOf(set)}
        practiceByField={practiceByField()}
      />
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
