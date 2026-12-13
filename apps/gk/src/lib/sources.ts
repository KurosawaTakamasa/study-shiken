/*
  ================================================================
  解説記事の出典（JDLA・法令・省庁などの一次資料）── G検定（JDLA Deep Learning for GENERAL）
  ================================================================
  解説記事（src/app/articles/<名前>/page.tsx）の末尾に並べる出典を、ここにまとめています。
  記事ごとに URL を書くと、ページが移ったときに直し忘れるためです（AIB のアプリの src/lib/aws-sources.ts と同じ考え方）。

  ■ 出典にしてよいもの（docs/spec/21-g-kentei.md 2章・3-2）
    - 試験の制度・数字 … JDLA（一般社団法人日本ディープラーニング協会）の公式のページだけ
    - 法律 … e-Gov 法令検索（デジタル庁が運営する、法令の本文の公式のデータベース）の条文だけ
    - ガイドライン … 作った省庁（総務省・経済産業省・文化庁など）のページだけ
    - AWS の試験（AIF との比べ）… AWS の公式のページだけ
    まとめ記事・市販の問題集・他社のサイトは、出典にしません。

  ■ いつ、何を確かめたか（2026-12-13。GK-5）
    - JDLA の「G検定とは」・特設サイト・開催結果（第5回・第6回）を開き、記事に書いた数字（時間・問題数・受験料・割引・
      2027年の日程・申込の締め切り・合否の発表の時期・合格率）を確かめた。合格基準と配点は、どのページにも書かれていない。
    - シラバスは、ダウンロードページ（最終更新 2026-05-13）を開いた。本体の PDF（2026年5月11日 第1.4版）は GK-1（2026-12-12）で読み、
      中項目とキーワードを docs/research/g-kentei/syllabus.md にまとめたもの。
    - 法律の条文は、e-Gov 法令検索の API（https://laws.e-gov.go.jp/api/2/law_data/<法令ID>）で、今の版（施行日）と条文を読んだ。
      記事の条番号は、この版のもの。法律は改正されるので、3か月ごとに確かめ直す（21-g-kentei.md 5章の GK-10）。
    - AI事業者ガイドラインは、総務省のページで最新の版（第1.2版・令和8年3月31日）を確かめ、本編の PDF を読んだ。
    - 文化庁の「AI と著作権に関する考え方について」は、文化庁のページと、概要の PDF（令和6年4月）を読んだ。
    - AWS 認定 AI プラクティショナー（AIF-C01）は、AWS の認定のページと試験ガイド（日本語）を開いた。

  ■ 記事を足すとき
    使う一次資料をここに1件ずつ足し、記事から SRC.<名前> で選びます。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月13日";

/**
 * 法律の版（e-Gov で確かめた、今の版の施行日）。記事の中で「どの版の条文か」を書くのに使う。
 * 改正があったら、ここと記事の条番号を一緒に直す。
 */
export const LAW_VERSIONS = {
  /** 個人情報の保護に関する法律（平成15年法律第57号） */
  appi: "2026年11月2日施行の版",
  /** 著作権法（昭和45年法律第48号） */
  copyright: "2026年6月24日施行の版",
  /** 特許法（昭和34年法律第121号） */
  patent: "2026年6月24日施行の版",
  /** 不正競争防止法（平成5年法律第47号） */
  unfairCompetition: "2026年5月21日施行の版",
  /** 人工知能関連技術の研究開発及び活用の推進に関する法律（令和7年法律第53号） */
  aiPromotion: "2025年9月1日施行の版",
} as const;

/** 出典の一覧（記事から SRC.jdlaGeneral のように選んで使う） */
export const SRC = {
  // ---- JDLA（試験の制度・数字） ----
  jdlaGeneral: {
    label: "G検定とは（JDLA の公式ページ。試験の概要・受験料・試験日程）",
    url: "https://www.jdla.org/certificate/general/",
  },
  jdlaStart: {
    label: "G検定 特設サイト（JDLA の公式ページ。受け方・Q&A）",
    url: "https://www.jdla.org/certificate/general/start/",
  },
  jdlaSyllabus: {
    label: "G検定の試験出題範囲（シラバス）G2024#6～（JDLA のダウンロードページ。本体は 2026年5月11日 第1.4版）",
    url: "https://www.jdla.org/download/g%e6%a4%9c%e5%ae%9a%e3%81%ae%e8%a9%a6%e9%a8%93%e5%87%ba%e9%a1%8c%e7%af%84%e5%9b%b2-%ef%bc%88%e3%82%b7%e3%83%a9%e3%83%90%e3%82%b9%ef%bc%89g20246%ef%bd%9ev1-4/",
  },
  jdlaResult2026_5: {
    label: "「2026年 第5回 G検定」オンライン試験/会場試験の開催結果（JDLA のお知らせ。2026-09-24）",
    url: "https://www.jdla.org/news/20260924001/",
  },
  jdlaResult2026_6: {
    label: "「2026年 第6回 G検定」オンライン試験の開催結果（JDLA のお知らせ。2026-11-24）",
    url: "https://www.jdla.org/news/20261124001/",
  },

  // ---- 法律（e-Gov 法令検索の条文） ----
  lawAppi: {
    label: "個人情報の保護に関する法律（平成15年法律第57号。e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/415AC0000000057",
  },
  lawCopyright: {
    label: "著作権法（昭和45年法律第48号。e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/345AC0000000048",
  },
  lawPatent: {
    label: "特許法（昭和34年法律第121号。e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/334AC0000000121",
  },
  lawUnfairCompetition: {
    label: "不正競争防止法（平成5年法律第47号。e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/405AC0000000047",
  },
  lawAiPromotion: {
    label: "人工知能関連技術の研究開発及び活用の推進に関する法律（令和7年法律第53号。e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/507AC0000000053",
  },

  // ---- 省庁のガイドライン・資料 ----
  aiGuidelinePage: {
    label: "「AI事業者ガイドライン」掲載ページ（総務省。最新は第1.2版・令和8年3月31日）",
    url: "https://www.soumu.go.jp/main_sosiki/kenkyu/ai_network/02ryutsu20_04000019.html",
  },
  aiGuidelinePdf: {
    label: "AI事業者ガイドライン（第1.2版）本編（総務省・経済産業省。令和8年3月31日。PDF）",
    url: "https://www.soumu.go.jp/main_content/001064279.pdf",
  },
  bunkaAiCopyright: {
    label: "AIと著作権について（文化庁のページ）",
    url: "https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html",
  },
  bunkaAiCopyrightSummary: {
    label: "文化審議会 著作権分科会 法制度小委員会「AIと著作権に関する考え方について」【概要】（文化庁著作権課。令和6年4月。PDF）",
    url: "https://www.bunka.go.jp/seisaku/bunkashingikai/chosakuken/pdf/94057901_01.pdf",
  },

  // ---- AWS（記事 gk-vs-aif で比べる AI プラクティショナー） ----
  aifCertJa: {
    label: "AWS 認定 AI プラクティショナー（AWS の認定のページ・日本語）",
    url: "https://aws.amazon.com/jp/certification/certified-ai-practitioner/",
  },
  aifGuideJa: {
    label: "AWS Certified AI Practitioner（AIF-C01）試験ガイド（日本語）",
    url: "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html",
  },
} satisfies Record<string, Src>;
