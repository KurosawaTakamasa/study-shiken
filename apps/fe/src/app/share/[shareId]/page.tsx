/*
  ================================================================
  /share/[shareId]：SNS でシェアされた結果カードのページ（M12。docs/spec/03-features.md 7章）
  ================================================================
  結果画面の「結果をシェアする」で作ったカード（ShareCard）を、だれでも見られるページです。
  X に URL を貼ると、X がこのページの <head> の OGP（og:image など）を読んで、
  結果カードの画像（/share/<ID>/image）つきで表示します。見に来た人には、カードとサイトへの案内を出します。

  ■ 個人の情報は出さない
    カードには userId・名前・メールアドレスを保存していません（amplify/data/resource.ts の ShareCard）。
    このページに出るのは、モード・点数・正解数・連続学習日数・受験日までの日数だけです。

  ■ 検索には出さない（noindex, follow）
    人ごとの結果のページは中身が薄く、数も増えていくので、検索には出しません（src/lib/seo.ts）。
    noindex でも、X などが OGP を読むのには影響しません。ページの中のリンクは、検索エンジンにたどってもらいます（follow）。

  ■ 見に来たときに読む
    カードの ID はシェアのたびに作られる値で、ビルドのときには分かりません。また、同じカードが上書きされて
    連続学習日数などが変わることもあります。そこで、URL の値を読む部分を <Suspense> で囲み、
    見に来たときにカードを読みます（Cache Components の決まり）。
*/

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

// withBasePath ＝ 住所の頭（/fe）を付ける関数。ふつうの <img> には Next.js が頭を付けないため（2026-12-21）
import { withBasePath } from "@study-shiken/ui/base-path";

import { SITE_NAME } from "../../../../shared/brand";
import { correctRate, SHARE_IMAGE_SIZE, SHARE_MODE_LABEL, shareHeadline } from "../../../../shared/share-card";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { NOINDEX, NOINDEX_FOLLOW, privatePage } from "@/lib/seo";
import { getShareCard } from "@/lib/share-cards";

/**
 * ページの <head> の中身（題名・説明・OGP）。カードの中身から作る。
 * X が読むのは、ここで作った og:image（カードの画像）と twitter:card です。
 */
export async function generateMetadata({ params }: PageProps<"/share/[shareId]">): Promise<Metadata> {
  const { shareId } = await params;
  const card = await getShareCard(shareId);
  if (!card) return privatePage("カードが見つかりません", "お探しの結果カードは見つかりませんでした。", NOINDEX);

  const path = `/share/${shareId}`;
  const title = `${shareHeadline(card)}でした`;
  const description = `基本情報技術者試験 ${shareHeadline(card)}（正答率${correctRate(card.correctCount, card.total)}%）。${SITE_NAME}は、本番CBTに近い画面で科目Bを練習できる無料のサイトです。`;
  const image = { url: `${path}/image`, ...SHARE_IMAGE_SIZE, alt: `結果カード。${shareHeadline(card)}` };
  return {
    title,
    description,
    /*
      検索には出さないが、ページの中のリンク（模擬試験・練習・トップ）はたどってもらう（2026-11-23 の SEO の更新）。
      X などから来た検索エンジンが、このページからサイトの中へ進めるようにするため。
    */
    robots: NOINDEX_FOLLOW,
    // ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わるので、サイト名なども書く（/q/[questionId] と同じ）
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** シェアのページ。URL の値は Promise なので <Suspense> の中で読む */
export default function SharePage({ params }: PageProps<"/share/[shareId]">) {
  return (
    // data-focus-screen ＝ 問題を解く画面・結果の画面の印（暗い表示と下のタブバーを使わない。2026-12-06。packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <main className="mx-auto w-full max-w-3xl px-4 py-8" data-focus-screen data-dark-ok>
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ shareId }) => (
          <ShareCardView shareId={shareId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * カード1枚分の表示。ない ID は 404。
 *
 * @param props.shareId URL のカードの ID
 */
async function ShareCardView({ shareId }: { shareId: string }) {
  const card = await getShareCard(shareId);
  if (!card) notFound();

  return (
    <>
      <PageHeader
        title={`${shareHeadline(card)}でした`}
        description={`基本情報技術者試験 科目Bの${SHARE_MODE_LABEL[card.mode]}の結果です。`}
      />
      {/*
        カードの画像。中の文字（点数など）は、画像が見えない人にも伝わるよう alt に書く。
        next/image ではなく img にしているのは、この画像がサーバーで作る PNG で、縮小・変換する必要がないため。
      */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={withBasePath(`/share/${shareId}/image`)}
        width={SHARE_IMAGE_SIZE.width}
        height={SHARE_IMAGE_SIZE.height}
        alt={`結果カード。${shareHeadline(card)}、正答率${correctRate(card.correctCount, card.total)}%`}
        className="mb-6 h-auto w-full rounded-lg border border-line shadow-sm"
        data-testid="share-card-image"
      />
      <section className="rounded-lg border border-line bg-paper p-4 sm:p-6" aria-labelledby="share-cta-title">
        <h2 id="share-cta-title" className="section-title mb-2">
          あなたも科目Bを解いてみませんか
        </h2>
        <p className="mb-4 text-sm">
          {SITE_NAME}は、本番のCBTに近い画面で、基本情報技術者試験の科目Bを練習できるサイトです。全問無料で、ログインしなくても解けます。
        </p>
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/mock">模擬試験を解く</LinkButton>
          <LinkButton href="/practice" variant="secondary">
            5問の練習を解く
          </LinkButton>
          <LinkButton href="/" variant="secondary">
            トップへ
          </LinkButton>
        </div>
      </section>
    </>
  );
}
