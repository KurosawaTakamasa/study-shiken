/*
  ================================================================
  /sets/[setId]：開始画面
  ================================================================
  セット名・問題数・構成（分野ごとの問題数）・標準の試験時間を表示し、
  試験時間を選んで開始します（docs/spec/03-features.md 2-1）。

  [setId] のように角かっこで囲んだフォルダ名は「動的ルート」です。
  /sets/mock-01 も /sets/practice-02 も、この1つのファイルで表示し、
  URL の該当部分（"mock-01" など）が params.setId に入ります。

  この画面の上半分（セットの情報）は、だれが見ても同じなので、サーバー側で作ります。
  試験時間の選択・前回の結果・開始ボタンは、ブラウザの localStorage を使うので、
  ブラウザ側の部品（StartForm）に分けています。
*/

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { countByCategory, getAllSets, getSet, minutesLabel, MODE_PAGES } from "@/lib/sets";
import { CATEGORY_LABELS } from "@/types/question";

import { StartForm } from "./StartForm";

/*
  generateStaticParams ＝ ビルドのときに作っておくページの一覧を Next.js に教える関数です。
  セットは sets.json にある数（模擬試験と練習）と決まっているので、すべてビルド時に作ります。
  これがないと、Cache Components では setId が「アクセスされるまで分からない値」として扱われ、
  <Suspense> で囲む必要が出てきます（node_modules/next/dist/docs の dynamic-routes.md）。
*/
export function generateStaticParams() {
  return getAllSets().map((s) => ({ setId: s.id }));
}

/** ページの題名を、セット名にする（ブラウザのタブに「模擬試験 第1回｜科目B演習」と出る） */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  return { title: getSet(setId)?.title ?? "セットが見つかりません" };
}

/**
 * 開始画面。
 * PageProps<"/sets/[setId]"> は Next.js 16 が自動で用意する型です。params は Promise（あとで値が届く約束）です。
 *
 * ここでは params を await せず、そのまま SetDetail に渡して、<Suspense> の中で読みます。
 * URL の値（params）は「どのリンクから来たか」で変わるので、Next.js はそれに頼らない部分
 * （戻るリンクなど）だけを先に読み込んでおき、移動した瞬間に表示します。URL の値を読む部分を
 * <Suspense> で囲まないと、その「先に表示できる部分」が作れず、開発サーバーが警告を出します。
 */
export default function SetStartPage({ params }: PageProps<"/sets/[setId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ setId }) => (
          <SetDetail setId={setId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * セットの情報と、開始の操作部分。
 *
 * "use cache" ＝ この部品の表示結果を、Next.js にキャッシュ（保存して使い回し）させる印です。
 * セットの情報はだれが見ても同じなので、キャッシュしても、ほかの人のデータが混ざる心配はありません
 * （利用者ごとに違うもの〈前回の結果、解答中のセッション〉は、ブラウザ側の StartForm で読みます）。
 *
 * @param props.setId セットのID（URL から取り出したもの）
 */
async function SetDetail({ setId }: { setId: string }) {
  "use cache";
  const set = getSet(setId);
  // 一覧にない setId（URL を手で書き換えた場合など）は、404 にする
  if (!set) notFound();

  const counts = countByCategory(set);
  const composition = (Object.keys(counts) as (keyof typeof counts)[])
    .filter((c) => counts[c] > 0)
    .map((c) => `${CATEGORY_LABELS[c]} ${counts[c]}問`)
    .join("・");

  const list = MODE_PAGES[set.mode];

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href={list.href} className="text-navy underline">
          {list.title}の一覧へ戻る
        </Link>
      </p>
      <h1 className="mb-4 text-2xl font-bold text-navy">{set.title}</h1>

      {/* dl ＝ 「項目名と値」の組を並べる HTML の部品（dt が項目名、dd が値） */}
      <dl className="mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border border-line bg-paper p-4">
        <dt className="text-sub">問題数</dt>
        <dd>{set.questionIds.length}問</dd>
        <dt className="text-sub">構成</dt>
        <dd>{composition}</dd>
        <dt className="text-sub">標準の試験時間</dt>
        <dd>{minutesLabel(set.minutes)}</dd>
        <dt className="text-sub">利用</dt>
        <dd>{set.isFree ? "無料（ログインなしでも解けます）" : "🔒 有料会員向け"}</dd>
        <dt className="text-sub">採点</dt>
        <dd>{set.mode === "mock" ? "1000点満点（600点で合格ライン）" : `正解数（${set.questionIds.length}問中）`}</dd>
      </dl>

      <StartForm
        setId={set.id}
        defaultMinutes={set.minutes}
        questionCount={set.questionIds.length}
        isFree={set.isFree}
      />
    </>
  );
}
