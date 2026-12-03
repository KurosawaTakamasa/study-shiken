/*
  ================================================================
  解説記事の出典（AWS の公式のページ）── AWS 認定 クラウドプラクティショナー（CLF-C02）
  ================================================================
  解説記事（src/app/articles/<名前>/page.tsx）の末尾に並べる出典を、ここにまとめています。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるためです（AWS AI のアプリ apps/aif/src/lib/aws-sources.ts と同じ考え方）。

  ■ 出典にしてよいもの
    AWS の公式のページ（aws.amazon.com・docs.aws.amazon.com）だけです。まとめ記事や他社の問題集は出典にしません。
    下のページは、すべて 2026-12-03 に開いて、記事に書いた数字（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）を
    確かめました。トップの「よくある質問」（src/lib/faq.ts）とも食い違わないことを確かめています。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月3日";

/** 出典の一覧（記事から SRC.guideJa のように選んで使う） */
export const SRC = {
  certJa: {
    label: "AWS Certified Cloud Practitioner（AWS の認定のページ・日本語）",
    url: "https://aws.amazon.com/jp/certification/certified-cloud-practitioner/",
  },
  certEn: {
    label: "AWS Certified Cloud Practitioner（AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/certified-cloud-practitioner/",
  },
  guideJa: {
    label: "AWS Certified Cloud Practitioner（CLF-C02）試験ガイド（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html",
  },
  domain1: {
    label: "CLF-C02 試験ガイド：コンテンツ分野 1: クラウドのコンセプト（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02-domain1.html",
  },
  domain2: {
    label: "CLF-C02 試験ガイド：コンテンツ分野 2: セキュリティとコンプライアンス（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02-domain2.html",
  },
  domain3: {
    label: "CLF-C02 試験ガイド：コンテンツ分野 3: クラウドテクノロジーとサービス（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02-domain3.html",
  },
  domain4: {
    label: "CLF-C02 試験ガイド：コンテンツ分野 4: 請求、料金、サポート（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02-domain4.html",
  },
  beforeTesting: {
    label: "Before testing（受験料・英語で受けるときの延長など。AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/policies/before-testing/",
  },
} satisfies Record<string, Src>;
