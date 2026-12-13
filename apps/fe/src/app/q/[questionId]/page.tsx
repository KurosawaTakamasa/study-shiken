/*
  ================================================================
  /q/[questionId]：公開の問題ページ（SNS の「今日の1問」の答えと解説）
  ================================================================
  X の投稿のリンクから来た人が、ログインなしで1問を解き、その場で正解と解説を見られるページです
  （docs/spec/05-operations.md 6-3）。最後に、模擬試験・練習（どれも無料）へ案内します。

  ■ 配信専用の問題だけ
    表示するのは、SNS の配信専用の問題（sns-0001〜）だけです。問題プールの問題（alg-0001 など）は 404 にします。
    問題プールの問題は、模擬試験・練習のセットの中で解くためのものです。ID を順に試すだけで1問ずつ見られてしまうと、
    セットの問題を前もって見られてしまうためです（もとは、有料の問題を守るための決まりでした）。

  ■ 正解・解説は、採点のあとに届く（配信の翌日からは、最初から載せる）
    配信の当日までは、このページ（サーバー側で作る HTML）に入れるのは、本文だけです。
    正解・解説は、「解答する」を押したあとに、サーバーの関数（actions.ts）が返します。
    配信の翌日からは、検索エンジンにも内容が伝わるよう、解説を最初から HTML に入れます。
    画面では「正解と解説を見る」を押すまで閉じておきます（2026-11-16 の SEO の更新。PastExplanation）。

  ■ 「今日」は、見に来たときに決める
    問題文の部分は、ビルドのときに作っておきます（静的）。ところが「配信が終わったか」は日によって変わるので、
    ビルドのときの日付で決めると、次にビルドするまで解説が出ません。
    そこで、解説の部分だけを <Suspense> で分け、connection()（「ここから先は、見に来た人がいるときに動かす」という印）
    のあとで今日の日付を読みます。Next.js（Cache Components）は、問題文の部分を前もって作り、解説の部分だけを
    見に来たときに作って、同じ HTML の続きとして送ります（部分的な事前レンダリング）。検索エンジンも、その続きまで読みます。

  ■ ほかの問題へのリンク（2026-11-18 の SEO の更新：内部リンク）
    ページの最後に「前に配信した問題・次に配信した問題・同じ分野の問題」へのリンクを並べます（RelatedQuestions）。
    前・次は配信の順です（番号の順とは限らないので、「前の問題」ではなく「前に配信した問題」と書きます）。
    以前は問題ページどうしのリンクがなく、1問解いたら一覧（/q）へ戻るしかありませんでした。
    リンクするのは配信した問題（今日の分まで）だけです。これも日によって変わるので、解説と同じく
    connection() のあと・<Suspense> の中で決めます。リンクの文字には番号・分野・難易度を入れます（snsQuestionLabel）。

  ■ この分野の解説記事へのリンク（2026-11-21 の SEO の更新：内部リンク）
    「ほかの問題も解く」の下に、問題の細かい分野に合う解説記事を1〜2本並べます（RelatedArticles）。
    選び方は src/lib/articles.ts の pickArticlesForSubCategory です（分野が合う記事がなければ、アルゴリズムかセキュリティの記事）。
    記事から問題ページへのリンクは 2026-11-18 に作ったので、その逆向きです。
    - 日付で変わらないので、<Suspense>・connection() の中ではなく、ビルドのときに作る部分に置きます。
    - 使うのは細かい分野（subCategory）だけです。細かい分野は題名（h1）にもう出ているので、答えの手がかりは増えません
      （問題のテーマ〈theme〉は手がかりになることがあるので使いません）。
    - 配信前の問題のページにも出します。記事へのリンクだけで、問題の中身は何も増えないためです。

  ■ サーバー側とブラウザ側の分け方
    問題文は、だれが見ても同じなので、サーバー側で作ります（このファイル）。
    解答の選択と採点の結果は、ブラウザ側の部品（SnsAnswerPanel）に分けています。
*/

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExplanationView } from "@/components/question/ExplanationView";
import { InlineText } from "@/components/question/InlineText";
import { QuestionView } from "@/components/question/QuestionView";
import { Card, PageHeader } from "@/components/ui/Card";
import { pickArticlesForSubCategory } from "@/lib/articles";
import { clampDescription, NOINDEX, SEO_DESCRIPTION_MAX_LENGTH, seoTitle } from "@/lib/seo";
import { getPastSnsExplanation, getRelatedSnsQuestions, type SnsQuestionLink } from "@/lib/sns-explanations";
import { SNS_IMAGE_SIZE } from "@/lib/sns-image";
import { allSnsQuestionIds, getPublicSnsBody, snsQuestionLabel, snsQuestionNumber } from "@/lib/sns-questions";
import { CATEGORY_LABELS, SUB_CATEGORY_LABELS, type QuestionBody } from "@/types/question";

import { SITE_NAME } from "../../../../shared/brand";
import { jstDate } from "../../../../shared/date";
import { SnsAnswerPanel } from "./SnsAnswerPanel";

/*
  generateStaticParams ＝ ビルドのときに作っておくページの一覧を Next.js に教える関数です。
  配信専用の問題は content/sns/ にある数と決まっているので、すべてビルド時に作ります
  （src/app/sets/[setId]/page.tsx と同じ考え方）。
*/
export function generateStaticParams() {
  return allSnsQuestionIds().map((questionId) => ({ questionId }));
}

/**
 * 問題文の先頭の文（lead）を、ふつうの文字に直して返す。
 * 問題文の中の書き方（{{a}} ＝ 空欄、**語句** ＝ 太字）は、ふつうの文字に直す。
 *
 * @param body 問題の本文
 * @returns 問題文の先頭の文
 */
function leadPlainText(body: QuestionBody): string {
  const lead = body.blocks.find((b) => b.t === "lead");
  const text = lead && "text" in lead ? lead.text : "";
  return text.replace(/\{\{([^{}]*)\}\}/g, "［$1］").replace(/\*\*(.+?)\*\*/g, "$1");
}

/**
 * 検索結果の説明文（meta description）を作る。
 *
 * ■ 形（2026-11-29 SEO の点検で変えた）
 *   「基本情報技術者試験 科目B「配列」の練習問題（今日の1問 No.1）。<問題文の先頭> ログインなしで解けて、正解と解説が見られます。」
 *   以前は「<問題文の先頭80字> 基本情報技術者試験 科目Bの練習問題。…」で、次の2つの困りごとがありました。
 *     - 120字を超えるページがあり、検索結果で後ろが切れていた
 *     - 問題文の先頭が同じ問題（「次の関数 f を呼び出したときの戻り値はどれか。」など）は、説明がまったく同じになっていた
 *   そこで、細かい分野と番号を前に置いて（番号はページごとに違うので、説明が重なることがない）、
 *   問題文の先頭は、120字に収まる分だけにしました（src/lib/seo.ts の SEO_DESCRIPTION_MAX_LENGTH）。
 *
 * @param body 問題の本文
 * @returns 120字以内の説明文
 */
function snsQuestionDescription(body: QuestionBody): string {
  const head = `基本情報技術者試験 科目B「${SUB_CATEGORY_LABELS[body.subCategory]}」の練習問題（今日の1問 No.${snsQuestionNumber(body.id)}）。`;
  const tail = " ログインなしで解けて、正解と解説が見られます。";
  // 問題文の先頭に使える字数（全体が 120 字に収まるように、前後の決まった文の分を引く）
  const room = SEO_DESCRIPTION_MAX_LENGTH - head.length - tail.length;
  return `${head}${clampDescription(leadPlainText(body), room)}${tail}`;
}

/**
 * 問題ページの題名（例：「今日の1問 No.1：配列（アルゴリズム・基礎）」）。
 * ページの題名（<title>）と、画面のいちばん大きな見出し（h1）の両方に使います。
 *
 * ■ なぜ h1 にも同じものを使うのか（2026-11-18 の SEO の更新）
 *   以前の h1 は「今日の1問 No.◯」だけで、どの問題ページも見出しから中身（分野）がわかりませんでした。
 *   検索エンジンは、題名と h1 が同じ内容を表していると「このページは何についてか」を読み取りやすいので、そろえます。
 * ■ 「科目B・」は入れない（2026-11-18）
 *   以前は「（科目B・情報セキュリティ・応用）」のように書いていましたが、後ろに付くサイトの名前と合わせて
 *   60字を超えるページがあり、検索結果で後ろが切れていました。「科目B」は説明文にあるので、題名からは外します。
 *
 * @param body 問題の本文
 * @returns 題名
 */
function snsQuestionTitle(body: QuestionBody): string {
  // 「No.1：配列（アルゴリズム・基礎）」の部分は、ほかのページからのリンクの文字と同じもの（src/lib/sns-questions.ts）
  return `今日の1問 ${snsQuestionLabel(body)}`;
}

/**
 * ページの題名・説明と、リンクを貼ったときのカード（OGP）の画像。
 *
 * ■ ページごとに違う題名・説明にする（2026-11-15 の SEO の更新）
 *   以前は、198 ページがすべて同じ題名・説明で、検索エンジンから「同じ内容のページがたくさんある」と見られやすかった。
 *   そこで、題名には番号・細かい分野・難易度を、説明には問題文の先頭を入れて、ページごとに違うものにした。
 * ■ 答えの手がかりは入れない
 *   問題のテーマ（theme）は、解き方の手がかりになることがあるので入れない。
 *   細かい分野（「配列」「探索」など）と問題文の先頭は、ページを開けば見える情報なので、入れても答えは漏れない。
 *
 * カードの画像は、投稿に使うのと同じ「今日の1問」の画像（/q/[問題ID]/x-image）です。
 */
export async function generateMetadata({ params }: PageProps<"/q/[questionId]">): Promise<Metadata> {
  const { questionId } = await params;
  const body = getPublicSnsBody(questionId);
  if (!body) return { title: "問題が見つかりません", description: "お探しの問題は見つかりませんでした。", robots: NOINDEX };

  const path = `/q/${body.id}`;
  const title = snsQuestionTitle(body);
  const description = snsQuestionDescription(body);
  const image = {
    url: `${path}/x-image`,
    ...SNS_IMAGE_SIZE,
    alt: `今日の1問。基本情報技術者試験 科目B・${CATEGORY_LABELS[body.category]}の問題`,
  };
  return {
    title: seoTitle(title),
    description,
    alternates: { canonical: path },
    // ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わるので、サイト名なども書く（src/lib/articles.ts と同じ）
    openGraph: { type: "article", siteName: SITE_NAME, locale: "ja_JP", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/**
 * 公開の問題ページ。
 * params（URL の値）は Promise なので、<Suspense> の中で読みます（理由は src/app/sets/[setId]/page.tsx の説明と同じ）。
 */
export default function SnsQuestionPage({ params }: PageProps<"/q/[questionId]">) {
  return (
    // data-focus-screen ＝ 問題を解く画面・結果の画面の印（暗い表示と下のタブバーを使わない。2026-12-06。packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <main className="mx-auto w-full max-w-3xl px-4 py-8" data-focus-screen data-dark-ok>
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ questionId }) => (
          <SnsQuestion questionId={questionId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 問題1問分の表示。
 *
 * @param props.questionId URL の問題ID
 */
function SnsQuestion({ questionId }: { questionId: string }) {
  // 配信専用で、公開してよい問題だけ。それ以外は 404（notFound() は、404 のページを出して処理を止める関数）
  const body = getPublicSnsBody(questionId);
  if (!body) notFound();

  const no = snsQuestionNumber(body.id);
  return (
    <>
      {/* パンくず：トップ ＞ 今日の1問（一覧 /q）＞ この問題。検索結果に道のりが出ることがある（Breadcrumbs.tsx） */}
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "今日の1問", href: "/q" },
          { name: `No.${no}`, href: `/q/${body.id}` },
        ]}
      />
      {/*
        見出し（h1）には分野と難易度が入っている（snsQuestionTitle）。
        説明文にも同じことを書くと、スマホでは同じ情報が2回続き、問題文までが遠くなるので、
        説明文は操作の案内だけにしている。
      */}
      <PageHeader
        title={snsQuestionTitle(body)}
        description="基本情報技術者試験 科目Bの練習問題です。答えを選んで「解答する」を押すと、正解と解説が見られます。"
      />
      <article
        aria-label="問題"
        className="mb-4 rounded-lg border border-line bg-paper p-4 shadow-sm max-sm:p-3 sm:p-6"
        data-testid="sns-question"
      >
        <QuestionView question={body} />
      </article>
      {/* ブラウザ側の部品に渡すのは、問題ID と選択肢の数だけ（正解・解説は渡さない） */}
      <SnsAnswerPanel questionId={body.id} optionCount={body.optionCount} />
      {/* 配信が終わった問題だけ、正解と解説を最初から載せる（見に来たときに決めるので、Suspense で分ける） */}
      <Suspense fallback={null}>
        <PastExplanation questionId={body.id} />
      </Suspense>
      {/* 前に配信した問題・次に配信した問題・同じ分野の問題へのリンク（配信した問題だけ。今日の日付で変わるので、これも Suspense で分ける） */}
      <Suspense fallback={null}>
        <RelatedQuestions body={body} />
      </Suspense>
      {/* この分野の解説記事（日付で変わらないので、Suspense の外。ファイル先頭の説明） */}
      <RelatedArticles
        heading="この分野の解説記事"
        slugs={pickArticlesForSubCategory(body.subCategory, body.category).map((a) => a.slug)}
      />
    </>
  );
}

/**
 * 配信が終わった問題の、正解と解説（「正解と解説を見る」を押すと開く）。
 * 配信の当日まで（まだ解いてほしい日）は、何も出しません。
 *
 * <details> と <summary> は、HTML にはじめからある「押すと開く・閉じる」の部品です。
 * JavaScript を使わずに動き、キーボードでも操作でき、読み上げソフトにも「開閉できる」と伝わります。
 * 閉じていても、中身は HTML に入っているので、検索エンジンは解説まで読めます。
 *
 * @param props.questionId 問題ID（公開してよいと確かめ済みのもの）
 */
async function PastExplanation({ questionId }: { questionId: string }) {
  // ここから先は、見に来た人がいるときに動かす（ビルドのときの日付で決めないため。ファイル先頭の説明）
  await connection();
  const past = getPastSnsExplanation(questionId, jstDate(new Date()));
  if (!past) return null;

  return (
    <Card as="section" aria-labelledby="sns-past-heading" className="mt-6" data-testid="sns-past-explanation">
      <h2 id="sns-past-heading" className="section-title mb-2">
        正解と解説
      </h2>
      <p className="mb-3 text-sm text-sub">
        {past.date.replaceAll("-", "/")} に配信した問題です。まず自分で解いてから開くと、力試しになります。
      </p>
      {/*
        ■ この問題のポイント（2026-12-13 の SEO の直し）
          解説の中の「出題のねらい」を、閉じずに見える形で出します。何を確かめる問題かが1文で分かるので、
          読む人は解く前に見通しを持てます。正解（記号）は書かれていないので、解く前に読んでも答えは分かりません。
          Search Console で問題ページの多くが「クロール済み - インデックス未登録」でした。閉じた中の文は軽く見られやすく、
          問題ページどうしは形がよく似ているので、ページごとに違う文を、開かなくても読める場所に置きます。
          配信の翌日からだけ出します（配信の当日までは、正解・解説の側のデータを HTML に入れない決まりのため）。
          開いた中の「出題のねらい」は、同じ文が2回出ないよう、出しません（hideAim）。
      */}
      <h3 className="mb-1 font-bold">この問題のポイント</h3>
      <p className="mb-3" data-testid="sns-point">
        <InlineText text={past.key.aim} />
      </p>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-bold text-navy underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel">
          正解と解説を見る
        </summary>
        <div className="mt-3">
          {/* 見出し「正解と解説」（h2）のすぐ下なので、解説の中の見出しは h3（ExplanationView の説明） */}
          <ExplanationView questionKey={past.key} headingLevel={3} hideAim />
        </div>
      </details>
    </Card>
  );
}

/** リンクの見た目（下線つき。色だけでリンクだと伝えないため。押しやすいよう高さ 44px 以上） */
const LINK_CLASS =
  "inline-flex min-h-11 items-center text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 問題ページの最後に並べる、ほかの問題へのリンク（前に配信した問題・次に配信した問題・同じ分野の問題）。
 * 前・次は配信の順なので、番号の前後だと思われないよう「前に配信した問題：」と書きます（配信は番号の順とは限らないため）。
 * 選び方は shared/sns.ts の pickRelatedSnsQuestions。リンクするのは配信した問題（今日の分まで）だけです。
 * リンクが1つもないとき（まだ1問しか配信していないなど）は、何も出しません。
 *
 * <nav> ＝ 「ほかのページへのリンクの集まり」という意味の HTML の要素。読み上げソフトで、ここへ飛べるようになる。
 *
 * @param props.body 今のページの問題の本文（公開してよいと確かめ済みのもの）
 */
async function RelatedQuestions({ body }: { body: QuestionBody }) {
  // ここから先は、見に来た人がいるときに動かす（配信した問題は日によって増えるため。ファイル先頭の説明）
  await connection();
  const { prev, next, sameField } = getRelatedSnsQuestions(body, jstDate(new Date()), 3);
  if (!prev && !next && sameField.length === 0) return null;

  /** 1つのリンク（「前に配信した問題：No.1：配列（アルゴリズム・基礎）」のように、何の問題かが分かる文字にする） */
  const item = (q: SnsQuestionLink, prefix: string) => (
    <li key={`${prefix}-${q.id}`}>
      <Link href={`/q/${q.id}`} className={LINK_CLASS}>
        {prefix}
        {snsQuestionLabel(q.body)}
      </Link>
    </li>
  );

  return (
    <Card className="mt-6" data-testid="sns-related">
      <nav aria-labelledby="sns-related-heading">
        <h2 id="sns-related-heading" className="section-title mb-2">
          ほかの問題も解く
        </h2>
        {(prev || next) && (
          <ul className="mb-3 space-y-1">
            {prev && item(prev, "前に配信した問題：")}
            {next && item(next, "次に配信した問題：")}
          </ul>
        )}
        {sameField.length > 0 && (
          <>
            <h3 className="mb-1 font-bold">同じ分野（{SUB_CATEGORY_LABELS[body.subCategory]}）の問題</h3>
            <ul className="space-y-1">{sameField.map((q) => item(q, ""))}</ul>
          </>
        )}
        <p className="mt-3 text-sm">
          <Link href="/q" className={LINK_CLASS}>
            今日の1問の一覧を見る
          </Link>
        </p>
      </nav>
    </Card>
  );
}
