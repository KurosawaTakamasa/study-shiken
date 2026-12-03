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

  ■ 2026-12-03 に足した出典（記事「責任共有モデル」「料金のしくみとサポートプラン」）
    sharedResponsibility 〜 dataExports も、2026-12-03 に開いて、記事に書いたこと（責任の分け方・割引の「最大○%」・
    無料利用枠のしくみ・道具の役割・サポートプランの応答時間と料金の下限・旧プランの終了日）を確かめました。
    サポートプランの中身はよく変わるので、記事には「今のプラン」（ベーシック・Business Support+・Enterprise Support・
    Unified Operations）だけを書いています（docs/spec/13-aws-clf-saa.md の 2-8 の決定）。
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
  // ---- 責任共有モデル（記事 clf-shared-responsibility）----
  sharedResponsibility: {
    label: "Shared Responsibility Model（責任共有モデル。AWS のコンプライアンスのページ・英語）",
    url: "https://aws.amazon.com/compliance/shared-responsibility-model/",
  },
  ec2Security: {
    label: "Security in Amazon EC2（Amazon EC2 ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-security.html",
  },
  rdsWelcome: {
    label: "What is Amazon RDS?（オンプレミス・EC2・RDS の管理の分担の表。Amazon RDS ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html",
  },
  rdsSecurity: {
    label: "Security in Amazon RDS（Amazon RDS ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.html",
  },
  lambdaSecurity: {
    label: "Security in AWS Lambda（AWS Lambda 開発者ガイド・英語）",
    url: "https://docs.aws.amazon.com/lambda/latest/dg/lambda-security.html",
  },
  lambdaRuntimeUpdates: {
    label: "Understanding how Lambda manages runtime updates（AWS Lambda 開発者ガイド・英語）",
    url: "https://docs.aws.amazon.com/lambda/latest/dg/runtimes-update.html",
  },
  // ---- 料金のしくみとサポートプラン（記事 clf-pricing-support）----
  ec2Pricing: {
    label: "Amazon EC2 Pricing（購入オプションと秒単位の請求。AWS の料金のページ・英語）",
    url: "https://aws.amazon.com/ec2/pricing/",
  },
  savingsPlansWhatIs: {
    label: "What are Savings Plans?（Savings Plans ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html",
  },
  savingsPlansTypes: {
    label: "Savings Plans types（Savings Plans ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/savingsplans/latest/userguide/plan-types.html",
  },
  reservedInstances: {
    label: "Reserved Instances for Amazon EC2 overview（Amazon EC2 ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-reserved-instances.html",
  },
  spot: {
    label: "Amazon EC2 Spot Instances（AWS の製品のページ・英語）",
    url: "https://aws.amazon.com/ec2/spot/",
  },
  spotNotices: {
    label: "Spot Instance interruption notices（Amazon EC2 ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html",
  },
  freeTier: {
    label: "Explore AWS services with AWS Free Tier（AWS Billing ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html",
  },
  pricingCalculator: {
    label: "What is AWS Pricing Calculator?（AWS 料金見積りツールのユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/pricing-calculator/latest/userguide/what-is-pricing-calculator.html",
  },
  costExplorer: {
    label: "Analyzing your costs and usage with AWS Cost Explorer（AWS Cost Management ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html",
  },
  budgets: {
    label: "Managing your costs with AWS Budgets（AWS Cost Management ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
  },
  dataExports: {
    label: "What is AWS Data Exports?（CUR 2.0。AWS Data Exports ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/cur/latest/userguide/what-is-data-exports.html",
  },
  consolidatedBilling: {
    label: "Consolidating billing for AWS Organizations（一括請求。AWS Billing ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/consolidated-billing.html",
  },
  supportPlansJa: {
    label: "AWS サポートプランの比較（AWS のサポートのページ・日本語）",
    url: "https://aws.amazon.com/jp/premiumsupport/plans/",
  },
  supportPlansGuide: {
    label: "AWS Support Plans（プランの機能と、旧プランの終了のお知らせ。AWS Support ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/awssupport/latest/user/aws-support-plans.html",
  },
  supportPricing: {
    label: "AWS Support Pricing（サポートプランの料金。AWS のサポートのページ・英語）",
    url: "https://aws.amazon.com/premiumsupport/pricing/",
  },
} satisfies Record<string, Src>;
