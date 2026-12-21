/*
  ================================================================
  解説記事の出典（AWS の公式のページ）── AWS 認定 デベロッパー アソシエイト（2026-12-21 の DVA-5。SEO の対策）
  ================================================================
  記事に書いた試験の事実（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）と AWS のサービスのことは、
  ここに並べた AWS の公式のページを開いて確かめたものだけです。まとめ記事や他社の問題集は、出典にしません
  （内容が古かったり、まちがっていたりすることがあるため）。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるので、ここ1か所にまとめています
  （SAA のアプリ apps/saa/src/lib/aws-sources.ts と同じ考え方）。

  ■ 確かめた中身（2026-12-21）
    - 認定のページ（日本語・英語）… 130分・65問（択一選択または複数選択）・150 USD・ピアソン VUE のテストセンターかオンライン監督・
      言語は英語・日本語・韓国語・ポルトガル語（ブラジル）・中国語（簡体字）・スペイン語（ラテンアメリカ）・有効期間3年
      （有効期限の前に、最新の版に合格するか、DevOps Engineer - Professional を取ると再認定）
    - 試験ガイド（日本語）… DVA-C03 の申し込みは 2026-12-01 から、DVA-C02 の最終受験日は 2026-11-30、
      受験対象者は AWS でのアプリの開発と保守の実務が1年以上、採点される 50問＋採点されない 15問、
      100〜1,000 の換算スコアで合格は 720、補整型（分野ごとの合否ラインなし）、未解答は不正解・推測の減点なし、
      択一選択（正解1・不正解3）と複数選択（5つ以上から正解2つ以上）、4つの分野と配点（30%・26%・22%・22%）、
      範囲外のジョブタスク（アーキテクチャの設計・CI/CD パイプラインの設計・IAM のユーザーとグループの管理・FM の選択や RAG の設計など）
    - 分野ごとのページ（domain1〜4）… 各分野のタスク
    - DVA-C02 と DVA-C03 の比較のページ … 配点の変化と、足された・変わった範囲
    - 受験料のページ … アソシエイトは 150 USD・20,000 円、英語で受けるときの 30分の延長（ESL +30）
  apps/dva/src/lib/faq.ts（トップのよくある質問）とも食い違いがないことを確かめました。
*/

import { SERVICE_SRC } from "./aws-sources-services";

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月21日";

/** 試験ガイドの置き場所（日本語）。分野ごとのページは、この後ろにファイルの名前を付ける */
const GUIDE_JA = "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/developer-associate-03";

/** 試験の出典の一覧（記事のファイルから SRC.guideJa のように選んで使う） */
const EXAM_SRC = {
  certJa: {
    label: "AWS Certified Developer - Associate（AWS の認定のページ）",
    url: "https://aws.amazon.com/jp/certification/certified-developer-associate/",
  },
  certEn: {
    label: "AWS Certified Developer - Associate（AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/certified-developer-associate/",
  },
  guideJa: {
    label: "AWS Certified Developer - Associate（DVA-C03）試験ガイド（日本語）",
    url: `${GUIDE_JA}/developer-associate-03.html`,
  },
  domain1: { label: "DVA-C03 試験ガイド：コンテンツ分野 1: AWS のサービスによる開発", url: `${GUIDE_JA}/developer-associate-03-domain1.html` },
  domain2: { label: "DVA-C03 試験ガイド：コンテンツ分野 2: セキュリティ", url: `${GUIDE_JA}/developer-associate-03-domain2.html` },
  domain3: { label: "DVA-C03 試験ガイド：コンテンツ分野 3: テストとデプロイ", url: `${GUIDE_JA}/developer-associate-03-domain3.html` },
  domain4: { label: "DVA-C03 試験ガイド：コンテンツ分野 4: トラブルシューティングと最適化", url: `${GUIDE_JA}/developer-associate-03-domain4.html` },
  inScope: { label: "DVA-C03 試験ガイド：対象の AWS サービス", url: `${GUIDE_JA}/dva-03-in-scope-services.html` },
  outOfScope: { label: "DVA-C03 試験ガイド：対象外の AWS サービス", url: `${GUIDE_JA}/dva-03-out-of-scope-services.html` },
  comparison: { label: "DVA-C03 試験ガイド：DVA-C02 と DVA-C03 の比較", url: `${GUIDE_JA}/dva-03-comparison.html` },
  fees: {
    label: "AWS 認定の受験の前に（受験料・英語で受けるときの延長。AWS のページ・英語）",
    url: "https://aws.amazon.com/certification/policies/before-testing/",
  },
} satisfies Record<string, Src>;

/*
  テーマ別の記事（Lambda・DynamoDB・デプロイの方式）の出典は、src/lib/aws-sources-services.ts に分けて置く
  （書いた日と確かめた中身を、記事ごとにまとめて書くため）。記事からは、どちらも SRC.○○ で選べる。
*/
/** 出典の一覧（試験の出典とサービスの出典を合わせたもの） */
export const SRC = { ...EXAM_SRC, ...SERVICE_SRC };
