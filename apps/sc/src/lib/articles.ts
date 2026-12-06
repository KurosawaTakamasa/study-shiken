/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── 情報処理安全確保支援士試験 科目A-2
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「科目A-2 はどんな試験か」「2027年度からどう変わるか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは AWS 認定のアプリ（apps/aib/src/lib/articles.ts）と同じです。

  ■ 2026-12-05 の時点
    記事の担当の下書き（docs/research/sc/articles/ の sc-overview.md・sc-new-system-2027.md・sc-a2-topics.md）を、
    3本の記事にしました（開発者の指示「記事については公開まで進めてね」2026-12-05）。
  ■ 2026-12-06 に6本を足した（開発者の依頼「情報処理安全確保支援士の SEO も」）
    検索語の調査（docs/research/sc/seo-keywords-2026-12-06.md）で選んだ、小さなサイトでも1ページめに入れそうな語をねらう記事です。
    新制度の科目B（選択式）の解き方・科目A-2 の1か月の計画・分野ごとの頻出論点（4本）。
    記事が0本になったときは、記事の一覧のページに「準備中」と出し、トップの解説記事の欄は出しません（src/app/page.tsx）。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・トップ・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（AWS 認定のアプリ apps/aib/src/app/articles/aib-overview/page.tsx を手本にする）
    3. 試験の制度・数字は、IPA の公式のページで確かめたことだけを書き、
       src/lib/ipa-sources.ts に URL と確認日を残して、記事の末尾に出典として載せる
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（記事はだれでも読めるので、
       解く前に正解が見えてしまう。CLAUDE.md の「絶対に守るルール」1）
    6. 入口のサイトのトップの記事のリンク（apps/portal/src/lib/home-content.ts の ARTICLE_LINKS）にも足す
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

import { articlePageMetadata } from "./seo";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1・記事の一覧・SNS のカードの題名・構造化データの headline に使う） */
  title: string;
  /**
   * 検索結果に出す短い題名（<title>。後ろに「｜スタディしけん」が付く）。
   * title は内容が分かるよう長めにしているので、そのままだと検索結果で後ろが「…」で切れる。
   * 検索されそうな言葉（試験の名前・科目A-2）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-12-05" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（1〜7。packages/cert-core の SC の7分野）。記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・合格点・勉強法）は空にする（空どうしは、たがいに関連する記事にする）。
   */
  relatedDomains?: readonly number[];
  /**
   * 記事の話題（packages/roadmap の Tag。G-4。2026-12-06）。記事の最後の「次のステップ」で、
   * 話題に合う練習の回と、範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   * 書かないときは、この試験の話題（roadmap の nodes.ts の tags）を使う。
   */
  tags?: readonly Tag[];
};

/** 説明（description）の長さの上限。検索結果では、長いと後ろが「…」で切れるため */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = 120;

/**
 * 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 合格点 → 勉強の進め方 → テーマ別）。
 */
export const ARTICLES: ArticleMeta[] = [
  /*
    最初の5本は、試験の全体の話（制度・新制度・科目B・科目A-2 全体の傾向・勉強の計画）で、7つの分野のどれか1つの記事ではないので、
    relatedDomains は空にする（空どうしは、たがいに「関連する記事」になる）。
  */
  {
    slug: "sc-overview",
    title: "情報処理安全確保支援士試験とは？科目・合格基準・合格率と難易度",
    // 下書きの「情報処理安全確保支援士試験とは：…」は、｜スタディしけん を付けると幅の上限を 1 超えるので、「試験」を外した
    seoTitle: "情報処理安全確保支援士とは：科目・合格率・難易度",
    description:
      "情報処理安全確保支援士試験（SC）の対象の人、科目A-1・A-2・Bの時間と形式、合格基準、受験者数と合格率、合格後の登録と3年ごとの更新を、IPA の公式の情報をもとにまとめます。",
    published: "2026-12-05",
    updated: "2026-12-05",
    tags: ["security", "network", "database"],
  },
  {
    slug: "sc-new-system-2027",
    title: "情報処理安全確保支援士の新制度：2027年度から何が変わるか",
    // 下書きの「…の新制度（2027年度〜）の変更点」は、｜スタディしけん を付けると幅の上限を 1 超えるので、カッコを外して短くした
    seoTitle: "情報処理安全確保支援士の新制度：2027年度の変更点",
    description:
      "2027年度の夏〜秋から、情報処理安全確保支援士試験は新しい制度に変わる予定です。科目B が記述式から選択式12問になる点、時間の短縮、いつから変わるか、今の受験者が気をつけることを、IPA の発表をもとに整理します。",
    published: "2026-12-05",
    updated: "2026-12-06",
    tags: ["security", "network", "database"],
  },
  {
    slug: "sc-kamoku-b-multiple-choice",
    title: "支援士 新制度の科目B（選択式12問）の解き方の見通し",
    // ねらう語：「支援士 科目B 選択式 解き方」「支援士 新制度 科目B 1問3答」（seo-keywords-2026-12-06.md 2章の1・2）
    seoTitle: "支援士 新制度の科目B 選択式12問の解き方",
    description:
      "2027年度からの情報処理安全確保支援士の科目B は、記述式から選択式12問（1問1答8問・1問3答4問）に変わる予定です。IPA のサンプル問題の形から、解き方と準備の見通しを整理します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["security", "network", "database"],
  },
  {
    slug: "sc-a2-topics",
    title: "支援士 科目A-2（午前Ⅱ）の頻出論点と勉強のしかた",
    seoTitle: "情報処理安全確保支援士 午前2（科目A-2）の頻出論点",
    description:
      "情報処理安全確保支援士の科目A-2（旧 午前Ⅱ）について、過去13回・325問を分野と論点に分けて数えた結果から、出題の割合、くり返し出る論点、新シラバス案で増える論点、勉強のしかたをまとめます。",
    published: "2026-12-05",
    updated: "2026-12-06",
    tags: ["security", "network", "database"],
  },
  {
    slug: "sc-a2-study-plan",
    title: "支援士 科目A-2（午前Ⅱ）の勉強の進め方と1か月の計画",
    // ねらう語：「支援士 科目A-2 1か月 計画」「支援士 午前2 勉強法」（seo-keywords-2026-12-06.md 2章の3）
    seoTitle: "支援士 午前2（科目A-2）の勉強法と1か月の計画",
    description:
      "情報処理安全確保支援士の科目A-2（旧 午前Ⅱ）を、4週間で仕上げる計画の例です。分野ごとの出題の割合から優先順位を決め、令和8年度後期（科目A群 2027年2月20日〜）から逆算します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["security", "network", "database"],
  },
  /*
    ここから下の4本は、7つの分野の頻出論点の記事。relatedDomains に扱う分野を入れる（記事の最後の「関連する記事」と、
    練習の一覧〈src/app/practice/page.tsx〉の「分野ごとの解説記事」に使う）。
  */
  {
    slug: "sc-a2-crypto-auth",
    title: "支援士 午前Ⅱ 暗号・認証・PKI の頻出論点：SAML・OAuth・CRL と OCSP・CRYPTREC",
    // ねらう語：「支援士 午前2 SAML OAuth 違い」「支援士 午前2 CRL OCSP」（2章の4・5）
    seoTitle: "支援士 午前2 暗号・認証・PKI の頻出論点",
    description:
      "情報処理安全確保支援士の科目A-2（午前Ⅱ）でいちばん出る暗号・認証・PKI の論点を、SAML と OAuth の違い、CRL と OCSP、CRYPTREC 暗号リスト、ハッシュと MAC の順に、取り違えやすい点と例題で整理します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["security"],
    relatedDomains: [1],
  },
  {
    slug: "sc-a2-network",
    title: "支援士 午前Ⅱ ネットワークの頻出論点：OP25B・DNSSEC・IEEE 802.1X・ファイアウォール",
    // ねらう語：「支援士 午前2 DNSSEC OP25B」（2章の6）
    seoTitle: "支援士 午前2 ネットワークの頻出論点：OP25B・DNSSEC",
    description:
      "情報処理安全確保支援士の科目A-2（午前Ⅱ）のネットワークとネットワークセキュリティから、OP25B とサブミッションポート、DNSSEC、IEEE 802.1X、ステートフルインスペクションなどを、取り違えやすい点と例題で整理します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["network", "security"],
    relatedDomains: [3, 6],
  },
  {
    slug: "sc-a2-attacks-web",
    title: "支援士 午前Ⅱ 攻撃手法と Web の頻出論点：サイドチャネル・DDoS・MITB・HSTS・CSRF",
    // ねらう語：「支援士 午前2 サイドチャネル MITB」「支援士 午前2 HSTS CSRF」（2章の7）
    seoTitle: "支援士 午前2 攻撃手法・Web の頻出論点",
    description:
      "情報処理安全確保支援士の科目A-2（午前Ⅱ）の攻撃手法と Web セキュリティから、サイドチャネル攻撃、反射型の DDoS、MITB、Pass the Hash、HSTS、CSRF、Cookie の属性を、攻撃と対策の組で整理します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["security"],
    relatedDomains: [2, 4],
  },
  {
    slug: "sc-a2-management-law",
    title: "支援士 午前Ⅱ 管理・制度・インシデント対応の頻出論点：ISMAP・NOTICE・フォレンジック・不正アクセス禁止法",
    // ねらう語：「支援士 午前2 不正アクセス禁止法」「フォレンジック 順序 支援士」（2章の8）
    seoTitle: "支援士 午前2 管理・制度・法規・インシデント対応",
    description:
      "情報処理安全確保支援士の科目A-2（午前Ⅱ）の管理・制度・インシデント対応から、CRYPTREC・ISMAP・NOTICE などの国の制度、証拠保全の順序、不正アクセス禁止法を、一次資料で確かめて整理します。",
    published: "2026-12-06",
    updated: "2026-12-06",
    tags: ["security"],
    relatedDomains: [5],
  },
];

/**
 * 名前（slug）から記事の情報を探す。見つからないときはエラーにする（一覧に足し忘れたときに、ビルドで気づけるように）。
 *
 * @param slug 記事の名前
 * @returns 記事の情報
 */
export function getArticle(slug: string): ArticleMeta {
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) throw new Error(`記事 ${slug} が src/lib/articles.ts の ARTICLES にありません`);
  return article;
}

/**
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（AWS AI のアプリの splitRelatedArticles と同じ考え方）。
 * 分野（relatedDomains）が1つでも重なる記事、または、どちらも分野を持たない記事（試験の全体の話）どうしを「関連する」とする。
 *
 * @param slug 今読んでいる記事の名前
 * @returns related ＝ 関連する記事（重なりの多い順）、others ＝ それ以外（ARTICLES の順）。どちらにも今の記事は入らない
 */
export function splitRelatedArticles(slug: string): { related: ArticleMeta[]; others: ArticleMeta[] } {
  const mine = getArticle(slug).relatedDomains ?? [];
  const candidates = ARTICLES.filter((a) => a.slug !== slug);
  const score = (a: ArticleMeta): number => {
    const theirs = a.relatedDomains ?? [];
    if (mine.length === 0 && theirs.length === 0) return 1;
    return theirs.filter((d) => mine.includes(d)).length;
  };
  // sort は安定（同じ値なら元の順のまま）なので、同じ強さの記事は読む順に並ぶ
  const related = candidates.filter((a) => score(a) > 0).sort((a, b) => score(b) - score(a));
  return { related, others: candidates.filter((a) => score(a) === 0) };
}

/**
 * "2026-12-03" を「2026年12月3日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-12-03" の形の日付
 * @returns 「2026年12月3日」の形の文字
 */
export function formatArticleDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 * 検索結果の題名は短い seoTitle、SNS のカードの題名は、内容がよく分かる長い title にする（SNS のカードは2行まで出せるため）。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  return articlePageMetadata({
    title: a.seoTitle,
    socialTitle: a.title,
    description: a.description,
    path: `/articles/${a.slug}`,
    published: a.published,
    modified: a.updated,
  });
}
