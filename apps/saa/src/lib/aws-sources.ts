/*
  ================================================================
  解説記事の出典（AWS の公式のページ）── AWS 認定 ソリューションアーキテクト アソシエイト（2026-12-03 の SEO の対策。AWS-9）
  ================================================================
  記事に書いた試験の事実（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）は、ここに並べた AWS の公式のページを
  2026-12-03 に開いて確かめたものだけです。まとめ記事や他社の問題集は、出典にしません（内容が古かったり、まちがっていたりすることがあるため）。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるので、ここ1か所にまとめています
  （AWS AI のアプリ apps/aif/src/lib/aws-sources.ts と同じ考え方）。

  ■ 確かめた中身（2026-12-03）
    - 認定のページ（日本語・英語）… 130分・65問・択一選択または複数選択・150 USD・ピアソン VUE のテストセンターかオンライン監督・
      日本語を含む10言語（イタリア語は 2026-12-31 のあとに終了）・有効期間3年
    - 試験ガイド（日本語）… 受験対象者は AWS でのクラウドの設計の実務が1年以上、採点される問題 50問＋採点されない問題 15問、
      100〜1,000 の換算スコアで合格は 720、補整型（分野ごとの合否ラインなし）、未解答は不正解・推測の減点なし、
      4つの分野と配点（30%・26%・24%・20%）、各分野のタスク
    - 受験料のページ … アソシエイトは 150 USD・20,000 円（1回分。税がかかる場合あり）、英語で受けるときの 30分の延長（ESL +30）
  apps/saa/src/lib/faq.ts（トップのよくある質問。2026-12-01 に確かめた）とも食い違いがないことを確かめました。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月3日";

/** 試験ガイドの置き場所（日本語）。分野ごとのページは、この後ろにファイルの名前を付ける */
const GUIDE_JA = "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/solutions-architect-associate-03";

/** 出典の一覧（記事のファイルから SRC.guideJa のように選んで使う） */
export const SRC = {
  certJa: {
    label: "AWS 認定 ソリューションアーキテクト – アソシエイト（AWS の認定のページ）",
    url: "https://aws.amazon.com/jp/certification/certified-solutions-architect-associate/",
  },
  certEn: {
    label: "AWS Certified Solutions Architect – Associate（AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
  },
  guideJa: {
    label: "AWS Certified Solutions Architect - Associate（SAA-C03）試験ガイド（日本語）",
    url: `${GUIDE_JA}/solutions-architect-associate-03.html`,
  },
  domain1: { label: "SAA-C03 試験ガイド：コンテンツ分野 1: セキュアなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain1.html` },
  domain2: { label: "SAA-C03 試験ガイド：コンテンツ分野 2: レジリエントなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain2.html` },
  domain3: { label: "SAA-C03 試験ガイド：コンテンツ分野 3: 高パフォーマンスなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain3.html` },
  domain4: { label: "SAA-C03 試験ガイド：コンテンツ分野 4: コストを最適化したアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain4.html` },
  inScope: { label: "SAA-C03 試験ガイド：対象の AWS サービス", url: `${GUIDE_JA}/saa-03-in-scope-services.html` },
  outOfScope: { label: "SAA-C03 試験ガイド：対象外の AWS サービス", url: `${GUIDE_JA}/saa-03-out-of-scope-services.html` },
  fees: {
    label: "AWS 認定の受験の前に（受験料・英語で受けるときの延長。AWS のページ・英語）",
    url: "https://aws.amazon.com/certification/policies/before-testing/",
  },
} satisfies Record<string, Src>;
