/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・論点の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/j1-mock-01 の「j1-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（AWS AI のアプリの /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。

  generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
  解く・採点するのは、ブラウザ側の部品 ExamRunner（サーバーアクションを呼ぶ）です。
*/

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { setQuestionIds, type Joho1Set } from "@study-shiken/joho1-core/sets";
import { topicName } from "@study-shiken/joho1-core/topics";
import { wordsForTopics } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamRunner } from "@/components/ExamRunner";
import { GuestRecordList } from "@/components/GuestRecordList";
import { setSummary } from "@/components/sets/SetList";
import { Notice, PageHeader } from "@/components/ui/Card";
import { findSet, loadBody, loadSets } from "@/lib/questions.server";

/**
 * 回の説明の文（画面の見出しの下と、検索結果の説明に使う）。回ごとに違う文にする
 * （どの回も同じ説明だと、検索エンジンが「中身の同じページ」とみなしやすいため）。
 *
 * @param set 回
 * @returns 説明の文
 */
function describe(set: Joho1Set): string {
  return set.mode === "mock"
    ? `共通テスト「情報Ⅰ」の${set.title.replace("【見本】", "")}。${setSummary(set)}。空欄ごとに解説つき。`
    : `共通テスト「情報Ⅰ」の論点 ${set.topic}「${topicName(set.topic ?? "")}」の練習 第${set.number}回。${setSummary(set)}。空欄ごとに解説つき。`;
}

/**
 * 回ごとの題名と正規の URL。
 * generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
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
 * 問題ごとの「関係する用語」（結果の画面で、解説の下に出す。問題の論点の用語を5つまで。slug と名前だけ）。
 * 用語は答えではない学習用のデータなので、解く前に渡してかまいません（問題の正解・解説とは別）。
 *
 * @param ids 回の問題の ID
 * @returns 問題の ID → 用語の並び
 */
function relatedWordMap(ids: string[]): Record<string, { slug: string; term: string }[]> {
  return Object.fromEntries(ids.map((id) => [id, wordsForTopics(loadBody(id).topics, 5).map((w) => ({ slug: w.slug, term: w.term }))]));
}

/**
 * 回のページ（外枠）。中身は <Suspense> の中の SetBody が URL の値を読んで作る。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default function SetPage({ params }: PageProps<"/sets/[setId]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ setId }) => (
          <SetBody setId={setId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 回の中身（見出し・解答の流れ・この回の中身・この回の記録）。
 *
 * @param props.setId URL の [setId] の文字（知らない ID なら 404）
 */
function SetBody({ setId }: { setId: string }) {
  const set = findSet(setId);
  if (!set) notFound();
  const list = set.mode === "mock" ? { name: "模擬試験", href: "/mock" } : { name: "論点の練習", href: "/practice" };
  return (
    <>
      {/* パンくず（画面の案内と、検索エンジン向けの BreadcrumbList を一緒に出す） */}
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }]} />
      <PageHeader
        title={set.title}
        description={set.mode === "mock" ? `${describe(set)}時間になると、それまでの解答で自動的に提出されます。` : describe(set)}
      />
      {set.draft && (
        <Notice kind="warning" title="見本の回です" className="mb-4" data-testid="draft-notice">
          <p className="text-sm">
            まだ確認の済んでいない問題で組んだ、画面の形を確かめるための回です。公開のときには、確認の済んだ問題の回に入れ替わります。
          </p>
        </Notice>
      )}
      <ExamRunner
        setId={set.id}
        title={set.title}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"}
        relatedWords={relatedWordMap(setQuestionIds(set))}
      />

      {/*
        この回の中身（大問の型と題材）。解く前に範囲を知りたい人のためと、ページごとに違う中身を検索エンジンに伝えるため。
        <details> ＝ 押すと開く欄（解いている間に目に入らないよう、最初は閉じておく）。正解は入っていない（body の title だけ）。
      */}
      <details className="mt-8 rounded-md border border-line bg-paper p-4" data-testid="set-contents">
        <summary className="min-h-11 cursor-pointer font-bold text-navy">この回の中身（{setQuestionIds(set).length}問）</summary>
        <div className="mt-3 space-y-3 text-sm">
          {set.sections.map((s) => (
            <section key={s.title}>
              <h2 className="mb-1 font-bold">{s.title}</h2>
              <ul className="list-disc space-y-0.5 pl-5">
                {s.questionIds.map((id) => {
                  const b = loadBody(id);
                  return (
                    <li key={id}>
                      {b.title}（{b.topics.map((t) => t).join("・")}）
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </details>

      <section aria-labelledby="set-records" className="mt-8">
        <h2 id="set-records" className="mb-2 text-lg font-bold text-navy">
          この回の記録
        </h2>
        <GuestRecordList setId={set.id} />
      </section>
    </>
  );
}
