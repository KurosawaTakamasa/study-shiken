/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・分野別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/aif-mock-01 の「aif-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（基本情報のアプリの /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。

  generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
  ログインしているかどうかで変わる部分（開始ボタンの案内・どこで採点するか）は、ブラウザ側の部品 ExamRunner が決めます。
*/

import { domainName } from "@study-shiken/aif-core/domains";
import { canGuestTake } from "@study-shiken/aif-core/guest-access";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ExamRunner } from "@/components/ExamRunner";
import { PageHeader } from "@/components/ui/Card";
import { findSet, loadSets } from "@/lib/questions.server";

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
  return { title: set.title, alternates: { canonical: `/sets/${set.id}` } };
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
  const description =
    set.mode === "mock"
      ? `${set.questionIds.length}問・${set.minutes}分。時間になると、それまでの解答で自動的に提出されます。`
      : `分野${set.domain}：${domainName(set.domain ?? 0)}。${set.questionIds.length}問・時間の制限なし。`;
  return (
    <>
      <PageHeader title={set.title} description={description} />
      <ExamRunner
        setId={set.id}
        guestAllowed={canGuestTake(set)}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"}
      />
    </>
  );
}
