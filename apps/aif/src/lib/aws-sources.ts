/*
  解説記事の出典（AWS の公式のページ）。2026-11-29 に確かめたもの。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるので、ここにまとめています。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日 */
export const SOURCES_CHECKED = "2026年11月29日";

export const SRC = {
  certJa: { label: "AWS 認定 AI プラクティショナー（AWS の認定のページ）", url: "https://aws.amazon.com/jp/certification/certified-ai-practitioner/" },
  certEn: { label: "AWS Certified AI Practitioner（AWS の認定のページ・英語）", url: "https://aws.amazon.com/certification/certified-ai-practitioner/" },
  guideJa: {
    label: "AWS 認定 AI プラクティショナー（AIF-C01）試験ガイド（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html",
  },
  guideEn: {
    label: "AWS Certified AI Practitioner (AIF-C01) Exam Guide（英語）",
    url: "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html",
  },
} satisfies Record<string, Src>;
