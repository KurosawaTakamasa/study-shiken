/*
  ================================================================
  解説記事の出典（AWS の公式のページ）── AWS 認定 AI Business Strategist（AIB-C01）
  ================================================================
  解説記事（src/app/articles/<名前>/page.tsx）の末尾に並べる出典を、ここにまとめています。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるためです（CLF・SAA・AWS AI のアプリの aws-sources.ts と同じ考え方）。

  ■ 出典にしてよいもの
    AWS の公式のページ（aws.amazon.com・docs.aws.amazon.com）だけです。まとめ記事や他社の問題集は出典にしません。
    下のページは、2026-12-03 に開いて、記事に書いた数字（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）を
    確かめたものです（docs/research/aws-aib/official-facts.md の 9章）。トップの「よくある質問」（src/lib/faq.ts）とも食い違わないようにします。

  ■ ベータ試験の値に注意
    2026-12-03 の時点でベータ試験の最中です。標準版が出ると、問題数・時間・受験料が変わります。
    そのときは、ここの出典を開き直し、記事・FAQ・試験の設定（packages/cert-core/src/exam-spec.ts）をまとめて直します。

  ■ 記事を足すとき
    別の担当が記事を足すときは、使う公式のページをここに1件ずつ足し、記事から SRC.<名前> で選びます。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月3日";

/** 出典の一覧（記事から SRC.guideJa のように選んで使う） */
export const SRC = {
  certJa: {
    label: "AWS Certified AI Business Strategist（AWS の認定のページ・日本語）",
    url: "https://aws.amazon.com/jp/certification/certified-ai-business-strategist/",
  },
  certEn: {
    label: "AWS Certified AI Business Strategist（AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/certified-ai-business-strategist/",
  },
  guideJa: {
    label: "AWS Certified AI Business Strategist（AIB-C01）試験ガイド（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html",
  },
  guideEn: {
    label: "AWS Certified AI Business Strategist（AIB-C01）Exam Guide（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html",
  },
  beforeTesting: {
    label: "受験の前のポリシー（受験料・ベータ試験。AWS の認定のページ・日本語）",
    url: "https://aws.amazon.com/jp/certification/policies/before-testing/",
  },
  blog: {
    label: "Introducing AWS Certified AI Business Strategist（AWS の公式ブログ・英語。2026-09-01）",
    url: "https://aws.amazon.com/blogs/training-and-certification/introducing-aws-certified-ai-business-strategist-built-for-the-people-who-scale-ai/",
  },

  // ---- ここから下は、記事6本（aib-domains など。2026-12-03）で足したもの ----
  // 下書き（docs/research/aws-aib/articles/*.md）を書いたときに、2026-12-03 に開いて確かめた。

  /** 試験ガイドの分野ごとのページ（タスクとスキルの一覧。英語版の文で確かめた） */
  guideDomain1: {
    label: "AIB-C01 試験ガイド：Content Domain 1: AI Fundamentals and Literacy（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01-domain1.html",
  },
  guideDomain2: {
    label: "AIB-C01 試験ガイド：Content Domain 2: AI Strategy and Business Value Creation（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01-domain2.html",
  },
  guideDomain3: {
    label: "AIB-C01 試験ガイド：Content Domain 3: AI Governance and Responsible AI Leadership（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01-domain3.html",
  },
  guideDomain4: {
    label: "AIB-C01 試験ガイド：Content Domain 4: Business Readiness, Leadership, and AI Transformation（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01-domain4.html",
  },
  guideInScope: {
    label: "AIB-C01 試験ガイド：対象の AWS サービスと機能（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/aib-01-in-scope-services.html",
  },
  guideOutOfScope: {
    label: "AIB-C01 試験ガイド：対象外の AWS サービスと機能（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/aib-01-out-of-scope-services.html",
  },
  /** 公式の教材（ページは画面を読み込む作りで、中身の一覧までは読めなかった。ページがあることだけを確かめた） */
  skillBuilder: {
    label: "AWS Skill Builder：AIB-C01 の試験準備プラン（Exam Prep Plan）",
    url: "https://skillbuilder.aws/category/exam-prep/ai-business-strategist-business-AIB-C01",
  },
  /** 責任ある AI の8つの観点（日本語の名前はこのページの表記に合わせた） */
  responsibleAiJa: {
    label: "AWS の責任ある AI（AWS のページ・日本語）",
    url: "https://aws.amazon.com/jp/ai/responsible-ai/",
  },
  /** 観点を10に分けて説明している資料（プライバシーとセキュリティ、正確性と堅牢性を分けている） */
  responsibleAiLens: {
    label: "Responsible AI Lens（AWS Well-Architected フレームワーク・英語）",
    url: "https://docs.aws.amazon.com/wellarchitected/latest/responsible-ai-lens/responsible-ai-lens.html",
  },
  /**
   * AWS CAF の AI 版。2026-12-03 の時点で、HTML 版のページは機械学習レンズのページへ転送されてしまうため、
   * 開いて中身を確かめられた PDF 版（2024-02-13 版）を出典にしている。
   */
  cafForAiPdf: {
    label: "AWS Cloud Adoption Framework for Artificial Intelligence, Machine Learning, and Generative AI（AWS のホワイトペーパー・PDF・英語）",
    url: "https://docs.aws.amazon.com/pdfs/whitepapers/latest/aws-caf-for-ai/aws-caf-for-ai.pdf",
  },
  bedrockGuardrails: {
    label: "Amazon Bedrock ガードレールを使用して有害なコンテンツを検出してフィルタリングする（ユーザーガイド・日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/bedrock/latest/userguide/guardrails.html",
  },
  bedrockPricing: {
    label: "Amazon Bedrock の料金（AWS のページ・英語）",
    url: "https://aws.amazon.com/bedrock/pricing/",
  },
  pricingCalculator: {
    label: "What is AWS Pricing Calculator?（AWS Pricing Calculator ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/pricing-calculator/latest/userguide/what-is-pricing-calculator.html",
  },
  costExplorer: {
    label: "Analyzing your costs and usage with AWS Cost Explorer（AWS Cost Management ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html",
  },
  /** 記事 aib-vs-aif で比べる AI プラクティショナー（AIF-C01）の公式のページ */
  aifCertJa: {
    label: "AWS 認定 AI プラクティショナー（AWS の認定のページ・日本語）",
    url: "https://aws.amazon.com/jp/certification/certified-ai-practitioner/",
  },
  aifGuideJa: {
    label: "AWS Certified AI Practitioner（AIF-C01）試験ガイド（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html",
  },
} satisfies Record<string, Src>;
