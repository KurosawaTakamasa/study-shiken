/*
  ================================================================
  /practice/[domain]：分野別の練習（1つの分野から10問・時間なし）
  ================================================================
  [domain] は URL の一部（/practice/3 の「3」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。
  1〜5 以外の値は 404（notFound）にします。URL はだれでも書き換えられるので、ここで確かめます。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます。囲まないと、開発サーバーが「URL のデータに触れた」と警告します
    （基本情報のアプリの /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。

  generateStaticParams ＝ ビルドのときに作っておくページ（1〜5）の一覧。
*/

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ExamRunner } from "@/components/ExamRunner";
import { Notice, PageHeader } from "@/components/ui/Card";
import { DOMAINS, domainName, parseDomain } from "@/lib/domains";
import { PRACTICE_COUNT } from "@/lib/exam-plan";
import { loadUsableBodies } from "@/lib/questions.server";

/** ビルドのときに作るページ（分野1〜5） */
export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domain: String(d.id) }));
}

/**
 * 分野別の練習のページ（外枠）。中身は <Suspense> の中の PracticeBody が URL の値を読んで作る。
 *
 * @param props.params URL の [domain] の値（Promise）
 */
export default function PracticePage({ params }: PageProps<"/practice/[domain]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ domain }) => (
          <PracticeBody value={domain} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 分野別の練習の中身。
 *
 * @param props.value URL の [domain] の文字（1〜5 のはず。違えば 404）
 */
function PracticeBody({ value }: { value: string }) {
  const domain = parseDomain(value);
  if (!domain) notFound();
  const ready = loadUsableBodies().filter((b) => b.domain === domain).length >= PRACTICE_COUNT;

  return (
    <>
      <PageHeader title={`分野${domain}：${domainName(domain)}`} description={`${PRACTICE_COUNT}問・時間の制限なし。`} />
      {ready ? (
        <ExamRunner request={{ mode: "practice", domain }} startLabel="練習を始める" />
      ) : (
        <Notice kind="info" title="準備中です" data-testid="not-ready">
          <p>この分野の問題を確認しています。</p>
        </Notice>
      )}
    </>
  );
}
