/*
  ================================================================
  /sets/[setId]：開始画面
  ================================================================
  セット名・問題数・構成（分野ごとの問題数）・標準の試験時間を表示し、
  試験時間を選んで開始します（docs/spec/03-features.md 2-1、見た目は docs/design/guidelines.md）。
  解く前に知っておきたいこと（時間は閉じても進む、途中の解答は保存される、など）も、ここで説明します。

  2026-11-18 の SEO の更新で、回ごとの「分野と難易度の内訳」（細かい分野ごと・難易度ごとの問題数）を足しました。
  40ページの文章がほぼ同じだと、検索エンジンに重複したページと見られやすいためです（src/lib/set-summary.ts）。
  出すのは問題数だけで、問題の本文・テーマ名・正解・解説は出しません（解く前に中身が分かってしまうため）。
  ただし、それでも回どうしのページがよく似ていたので、2026-11-21 からこのページは検索に出さず（noindex, follow）、
  各回の内訳を模擬試験・練習の一覧（/mock・/practice）にまとめて、そちらを検索に出しています（generateMetadata の説明）。

  [setId] のように角かっこで囲んだフォルダ名は「動的ルート」です。
  /sets/mock-01 も /sets/practice-02 も、この1つのファイルで表示し、
  URL の該当部分（"mock-01" など）が params.setId に入ります。

  この画面の上半分（セットの情報）は、だれが見ても同じなので、サーバー側で作ります。
  試験時間の選択・前回の結果・開始ボタンは、ブラウザの localStorage を使うので、
  ブラウザ側の部品（StartForm）に分けています。

  並び順（2026-11-26 の使いやすさの改善で変えた）：
    題名 → 時間を選んで始める（StartForm）→ 解く前に知っておきたいこと → セットの内容 → 分野と難易度の内訳 → 解説記事
  以前は「開始する」がいちばん下にあり、PC でも2画面ほどスクロールしないと見えませんでした。
  この画面に来た人のいちばんの目的は解き始めることなので、操作を題名のすぐ下に置き、説明はそのあとに回しています。
  「画面を閉じても時間は進む」という大事な注意は、StartForm の開始ボタンのすぐ上にも短く出しています。

  いちばん下には、解く前・解いたあとに読むと役に立つ解説記事へのリンクを置きます
  （RelatedArticles。2026-11-21 の SEO の更新）。開始ボタンより上に置かないのは、
  このページに来た人のいちばんの目的（解き始めること）のじゃまをしないためです。
*/

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { featureSubCategoryLimit, setPageDescription, type SetSummary } from "@/lib/set-summary";
import { countByCategory, getAllSets, getSet, getSetSummary, minutesLabel, MODE_PAGES } from "@/lib/sets";
import { CATEGORY_LABELS } from "@/types/question";

import { SCORING_RULES, type ExamMode } from "../../../../shared/grading";
import { isGuestSet } from "../../../../shared/guest-access";

import { StartForm } from "./StartForm";
import { NOINDEX, NOINDEX_FOLLOW, publicPage } from "@/lib/seo";

/*
  モードごとに、開始ボタンの下に並べる解説記事（記事の名前は src/lib/articles.ts の ARTICLES の slug）。
  模擬試験は時間配分と合格点、練習は勉強法とトレースのやり方。どちらも「この回を解く人」がすぐ使える話です。
*/
const ARTICLES_BY_MODE: Record<ExamMode, readonly string[]> = {
  mock: ["kamoku-b-time-management", "kamoku-b-passing-score"],
  practice: ["kamoku-b-study-method", "kamoku-b-trace"],
};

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
 * 説明文には、回ごとの特徴（多い分野と難易度ごとの問題数）を入れ、40ページで同じ文にならないようにする
 * （src/lib/set-summary.ts の setPageDescription。重ならないことと、120文字以内に収まることは set-summary.test.ts で確かめている）。
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  const set = getSet(setId);
  if (!set) return { title: "セットが見つかりません", robots: NOINDEX };
  return {
    ...publicPage(
      `/sets/${set.id}`,
      `科目B ${set.title}（${set.questionIds.length}問・${minutesLabel(set.minutes)}、無料）`,
      setPageDescription({
        title: set.title,
        summary: getSetSummary(set),
        maxSubCategories: featureSubCategoryLimit(set.mode),
        guestOk: isGuestSet(set),
      }),
    ),
    /*
      検索には出さない（noindex）が、ページの中のリンクはたどってよい（follow）。2026-11-21 の SEO の更新（開発者の決定）。
      ■ なぜ検索に出さないのか
        どの回のページも、回ごとに違うのは「分野と難易度の内訳」だけで、互いによく似ています。
        Search Console でも「クロール済み - インデックス未登録」にたくさん出ていました。
        似たページを46個出すより、各回の内訳をまとめた一覧（/mock・/practice）を1ページずつ出すほうが、検索で評価されやすいためです。
        sitemap.xml からも外しています（src/app/sitemap.ts）。
      ■ 日付で変わらないので、ふつうの（ビルドのときに決まる）metadata でよい
        問題ページ（/q/…）と違って、セットのページを検索に出すかどうかは日によって変わりません。
      ■ canonical（正規の URL）は、このページ自身のまま
        noindex のページの canonical を別のページ（たとえば /mock）に向けると、「このページは /mock と同じもの」と
        「このページを検索に出さないで」という食い違った合図になり、Google はこの組み合わせをすすめていません。
        自分自身を指す canonical は「?utm_… の付いた URL もこのページと同じ」と伝えるだけで、noindex と食い違わないので、そのままにします。
      robots は publicPage の結果に足すだけなので、題名・説明文は今までと同じです。
    */
    robots: NOINDEX_FOLLOW,
  };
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

  const summary = getSetSummary(set);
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

      {/* 開始の操作をいちばん上に置く（このファイルの先頭の「並び順」の説明） */}
      <StartForm
        setId={set.id}
        defaultMinutes={set.minutes}
        questionCount={set.questionIds.length}
        guestOk={isGuestSet(set)}
      />

      <section aria-labelledby="notes-heading" className="my-8">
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

      <SetBreakdown summary={summary} />

      <RelatedArticles heading="あわせて読みたい解説記事" slugs={ARTICLES_BY_MODE[set.mode]} />
    </>
  );
}

/**
 * 「分野と難易度の内訳」の表示。回ごとに違う内容なので、ページごとの違いにもなります。
 *
 * 細かい分野は、分野（アルゴリズム・セキュリティ）ごとに、問題数の多い順に並べます。
 * 1行は「分野の名前 …… ○問」の形です。ul（箇条書き）にしているのは、読み上げソフトで
 * 「○項目のリスト」と伝わり、項目の数が分かりやすいためです。
 * スマホ幅（375px）では分野のまとまりを縦に、広い画面（sm: ＝ 幅 640px 以上）では横に並べます。
 * 分野の名前が長くても、名前の側（min-w-0）が折り返し、問題数の側（shrink-0）は崩れないようにしています。
 *
 * @param props.summary セットの内訳（src/lib/sets.ts の getSetSummary）
 */
function SetBreakdown({ summary }: { summary: SetSummary }) {
  return (
    <Card as="section" aria-labelledby="breakdown-heading" className="mb-8">
      <h2 id="breakdown-heading" className="mb-1 text-lg font-bold text-navy">
        分野と難易度の内訳
      </h2>
      <p className="mb-4 text-sm text-sub">この回に出る問題の数を、分野ごと・難易度ごとにまとめました。問題の中身は、始めると表示されます。</p>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {summary.groups.map((g) => (
          <div key={g.category}>
            <h3 className="mb-2 font-bold">
              {g.label}（{g.count}問）
            </h3>
            <BreakdownList rows={g.subCategories.map((s) => ({ key: s.subCategory, label: s.label, count: s.count }))} />
          </div>
        ))}
        <div>
          <h3 className="mb-2 font-bold">難易度</h3>
          <BreakdownList
            rows={summary.difficulties.map((d) => ({ key: String(d.difficulty), label: d.label, count: d.count }))}
          />
        </div>
      </div>
    </Card>
  );
}

/**
 * 「名前 …… ○問」の行を並べた箇条書き（SetBreakdown の中で使う）。
 *
 * @param props.rows 行の一覧。key は React が行を見分けるための値（同じリストの中で重ならないもの）
 */
function BreakdownList({ rows }: { rows: { key: string; label: string; count: number }[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((r) => (
        <li key={r.key} className="flex items-baseline justify-between gap-3 py-1.5">
          <span className="min-w-0">{r.label}</span>
          <span className="shrink-0 font-bold tabular-nums">{r.count}問</span>
        </li>
      ))}
    </ul>
  );
}
