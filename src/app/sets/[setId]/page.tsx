/*
  ================================================================
  /sets/[setId]：開始画面
  ================================================================
  セット名・問題数・構成（分野ごとの問題数）・標準の試験時間を表示し、
  試験時間を選んで開始します（docs/spec/03-features.md 2-1、見た目は docs/design/guidelines.md）。
  解く前に知っておきたいこと（時間は閉じても進む、途中の解答は保存される、など）も、ここで説明します。

  [setId] のように角かっこで囲んだフォルダ名は「動的ルート」です。
  /sets/mock-01 も /sets/practice-02 も、この1つのファイルで表示し、
  URL の該当部分（"mock-01" など）が params.setId に入ります。

  この画面の上半分（セットの情報）は、だれが見ても同じなので、サーバー側で作ります。
  試験時間の選択・前回の結果・開始ボタンは、ブラウザの localStorage を使うので、
  ブラウザ側の部品（StartForm）に分けています。
*/

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { countByCategory, getAllSets, getSet, minutesLabel, MODE_PAGES } from "@/lib/sets";
import { CATEGORY_LABELS } from "@/types/question";

import { SCORING_RULES } from "../../../../shared/grading";
import { isGuestSet } from "../../../../shared/guest-access";

import { StartForm } from "./StartForm";
import { NOINDEX, publicPage } from "@/lib/seo";

/*
  generateStaticParams ＝ ビルドのときに作っておくページの一覧を Next.js に教える関数です。
  セットは sets.json にある数（模擬試験と練習）と決まっているので、すべてビルド時に作ります。
  これがないと、Cache Components では setId が「アクセスされるまで分からない値」として扱われ、
  <Suspense> で囲む必要が出てきます（node_modules/next/dist/docs の dynamic-routes.md）。
*/
export function generateStaticParams() {
  return getAllSets().map((s) => ({ setId: s.id }));
}

/**
 * ページの題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）。
 * 題名は「科目B 模擬試験 第1回（20問・100分、無料）」のように、検索される言葉とセットの名前を入れる。
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  const set = getSet(setId);
  if (!set) return { title: "セットが見つかりません", robots: NOINDEX };
  return publicPage(
    `/sets/${set.id}`,
    `科目B ${set.title}（${set.questionIds.length}問・${minutesLabel(set.minutes)}、無料）`,
    `基本情報技術者試験 科目Bの${set.title}。${MODE_PAGES[set.mode].description}` +
      (isGuestSet(set) ? "無料で、会員登録なしでも解けます。" : "無料（ログインして解きます。登録は無料）。") +
      "全問に解説つき。",
  );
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
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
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
  const rule = SCORING_RULES[set.mode];

  return (
    <>
      {/*
        パンくず：トップ ＞ 模擬試験（一覧）＞ このセット。一覧へ戻るリンクも兼ねる。
        検索結果に道のりが出ることがある（src/components/Breadcrumbs.tsx。2026-11-16 の SEO の更新）
      */}
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: list.title, href: list.href },
          { name: set.title, href: `/sets/${set.id}` },
        ]}
      />
      <PageHeader title={set.title} description={list.description} />

      {/* section には見出しを付け、aria-labelledby で結ぶ（読み上げソフトで「どのまとまりか」が伝わるように） */}
      <Card as="section" aria-labelledby="set-info-heading" className="mb-8">
        <h2 id="set-info-heading" className="mb-3 text-lg font-bold text-navy">
          セットの内容
        </h2>
        {/*
          dl ＝ 「項目名と値」の組を並べる HTML の部品（dt が項目名、dd が値）。
          スマホ幅では項目名と値を縦に、広い画面では横に並べます（sm: は「幅 640px 以上のとき」の意味）。
        */}
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr] sm:gap-y-2">
          <dt className="text-sm text-sub sm:text-base">問題数</dt>
          <dd className="mb-2 font-bold sm:mb-0">{set.questionIds.length}問</dd>
          <dt className="text-sm text-sub sm:text-base">構成</dt>
          <dd className="mb-2 sm:mb-0">{composition}</dd>
          <dt className="text-sm text-sub sm:text-base">標準の試験時間</dt>
          <dd className="mb-2 sm:mb-0">{minutesLabel(set.minutes)}</dd>
          <dt className="text-sm text-sub sm:text-base">利用</dt>
          <dd className="mb-2 sm:mb-0">
            {isGuestSet(set) ? "無料（ログインしなくても解けます）" : "無料（ログインすると解けます。登録も無料）"}
          </dd>
          <dt className="text-sm text-sub sm:text-base">採点</dt>
          <dd>
            {rule.kind === "points"
              ? `${rule.maxScore}点満点（${rule.passLine}点で合格ライン）`
              : `正解数（${set.questionIds.length}問中）`}
          </dd>
        </dl>
      </Card>

      <section aria-labelledby="notes-heading" className="mb-8">
        <h2 id="notes-heading" className="mb-3 text-lg font-bold text-navy">
          解く前に知っておきたいこと
        </h2>
        {/* 今の解答画面の動き（src/app/exam/[sessionId]/ExamScreen.tsx）を、そのまま説明しています */}
        <ul className="list-disc space-y-2 pl-6">
          <li>
            試験時間を決めて始めると、画面を閉じている間も時間は進みます。時間になると、それまでの解答で自動的に提出されます。
          </li>
          <li>
            解答は途中でも保存されます。閉じてしまっても、この画面の「続きから再開する」から続けられます（ログインしているときはアカウントに、ログインしていないときはこのブラウザに保存されます）。
          </li>
          <li>ログインしていないときに保存できる「解答中のセット」は、1つだけです。</li>
          {rule.kind === "points" && (
            <li>
              本番の試験は、問題ごとの難しさなども考えて点数を決める方式（IRT）で採点されます。ここでの点数は目安です。
            </li>
          )}
        </ul>
      </section>

      <StartForm
        setId={set.id}
        defaultMinutes={set.minutes}
        questionCount={set.questionIds.length}
        guestOk={isGuestSet(set)}
      />
    </>
  );
}
