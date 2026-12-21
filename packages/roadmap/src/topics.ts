/*
  ================================================================
  話題（タグ）と、話題ごとの練習の回・試験の説明の記事
  ================================================================
  記事や問題の「話題」（セキュリティ・クラウド・AI など）を、試験をまたいで共通の言葉（Tag）で表します
  （docs/spec/17-growth.md 5-2。G-2）。
    ・TOPIC_LINKS … 話題 → その試験で、その話題を練習できる回（setId）
    ・OVERVIEW_ARTICLES … 試験 → その試験の全体を説明する記事（「〜とは？」の記事）
  recommend.ts の recommendNext が、ここから「練習」と「記事」を選びます。

  ■ setId と記事の slug は、でっちあげない
    setId は各アプリの content/sets/sets.json に実在する回の id、記事の slug は各アプリの
    src/app/articles/<slug> に実在するページだけを書きます（roadmap.test.ts で、ファイルを読んで確かめます）。
    回は、なるべく「第1回」を選んでいます。各試験で、各分野の練習の第1回は登録なしでも解けるためです
    （ゲストの範囲。登録の前の人にもすすめられる）。

  ■ 話題を足すとき
    TAGS に1件足し、TOPIC_LINKS に「その話題を練習できる回」を足す。nodes.ts の試験の tags にも足す。
*/

import type { ExamId } from "./nodes";

/** 話題のタグ（英語の短い名前。画面には TAGS の label を出す） */
export type Tag =
  | "algorithm"
  | "programming"
  | "security"
  | "network"
  | "database"
  | "cloud"
  | "ai"
  | "data"
  | "business"
  | "biology";

/** 話題の一覧と、画面に出す名前 */
export const TAGS: readonly { tag: Tag; label: string }[] = [
  { tag: "algorithm", label: "アルゴリズム" },
  { tag: "programming", label: "プログラミング" },
  { tag: "security", label: "情報セキュリティ" },
  { tag: "network", label: "ネットワーク" },
  { tag: "database", label: "データベース" },
  { tag: "cloud", label: "クラウド" },
  { tag: "ai", label: "AI・機械学習" },
  { tag: "data", label: "データの活用" },
  { tag: "business", label: "ビジネス・経営" },
  { tag: "biology", label: "生物" },
];

/**
 * タグの画面に出す名前を返す。
 *
 * @param tag タグ
 * @returns 名前（知らないタグなら、タグの文字のまま）
 */
export function tagLabel(tag: Tag): string {
  return TAGS.find((t) => t.tag === tag)?.label ?? tag;
}

/** 話題 → 練習の回のつながり1本 */
export type TopicLink = {
  tag: Tag;
  exam: ExamId;
  /** その試験のアプリの回の id（<アプリの URL>/sets/<setId> で開ける）と、画面に出す名前 */
  practice: { setId: string; label: string };
};

/**
 * 話題ごとの練習の回。同じ試験・同じ話題の中では、上に書いたものほど先にすすめる。
 * label の分野の名前は、各試験の分野の名前（cert-core の exam-spec.ts・aif-core の domains.ts・joho1-core の topics.ts・
 * bio の回の題名）に合わせた。
 * 基本情報の練習の回は、どの回も「アルゴリズムとプログラミング4問＋情報セキュリティ1問」の組なので、話題によらず第1回をすすめる。
 */
export const TOPIC_LINKS: readonly TopicLink[] = [
  /* ---- 基本情報 科目B ---- */
  { tag: "algorithm", exam: "fe", practice: { setId: "practice-01", label: "練習 第1回（アルゴリズムとプログラミング・情報セキュリティ）" } },
  { tag: "programming", exam: "fe", practice: { setId: "practice-01", label: "練習 第1回（アルゴリズムとプログラミング・情報セキュリティ）" } },
  { tag: "security", exam: "fe", practice: { setId: "practice-01", label: "練習 第1回（アルゴリズムとプログラミング・情報セキュリティ）" } },

  /* ---- 情報処理安全確保支援士 科目A-2（7つの分野） ---- */
  { tag: "security", exam: "sc", practice: { setId: "sc-p1-01", label: "暗号・認証・PKI の練習 第1回" } },
  { tag: "security", exam: "sc", practice: { setId: "sc-p2-01", label: "攻撃手法・マルウェアの練習 第1回" } },
  { tag: "security", exam: "sc", practice: { setId: "sc-p5-01", label: "セキュリティ管理・規格・法規・インシデント対応の練習 第1回" } },
  { tag: "network", exam: "sc", practice: { setId: "sc-p3-01", label: "ネットワークセキュリティの練習 第1回" } },
  { tag: "network", exam: "sc", practice: { setId: "sc-p6-01", label: "ネットワークの練習 第1回" } },
  { tag: "database", exam: "sc", practice: { setId: "sc-p7-01", label: "データベース・開発・サービスマネジメント・システム監査の練習 第1回" } },

  /* ---- AWS 認定 クラウドプラクティショナー（4つの分野） ---- */
  { tag: "cloud", exam: "clf", practice: { setId: "clf-p1-01", label: "クラウドのコンセプトの練習 第1回" } },
  { tag: "cloud", exam: "clf", practice: { setId: "clf-p3-01", label: "クラウドテクノロジーとサービスの練習 第1回" } },
  { tag: "security", exam: "clf", practice: { setId: "clf-p2-01", label: "セキュリティとコンプライアンスの練習 第1回" } },

  /* ---- AWS 認定 AI プラクティショナー（5つの分野） ---- */
  { tag: "ai", exam: "aif", practice: { setId: "aif-p1-01", label: "AI と ML の基礎の練習 第1回" } },
  { tag: "ai", exam: "aif", practice: { setId: "aif-p2-01", label: "GenAI の基礎の練習 第1回" } },
  { tag: "cloud", exam: "aif", practice: { setId: "aif-p3-01", label: "基盤モデルの応用の練習 第1回" } },
  {
    tag: "security",
    exam: "aif",
    practice: { setId: "aif-p5-01", label: "AI ソリューションのセキュリティ、コンプライアンス、ガバナンスの練習 第1回" },
  },

  /* ---- AWS 認定 ソリューションアーキテクト アソシエイト（4つの分野） ---- */
  { tag: "security", exam: "saa", practice: { setId: "saa-p1-01", label: "セキュアなアーキテクチャの設計の練習 第1回" } },
  { tag: "cloud", exam: "saa", practice: { setId: "saa-p2-01", label: "レジリエントなアーキテクチャの設計の練習 第1回" } },
  { tag: "network", exam: "saa", practice: { setId: "saa-p3-01", label: "高パフォーマンスなアーキテクチャの設計の練習 第1回" } },

  /* ---- AWS 認定 デベロッパー アソシエイト（4つの分野。2026-12-21 の DVA-5 で記事を書いたときに足した） ---- */
  { tag: "programming", exam: "dva", practice: { setId: "dva-p1-01", label: "AWS のサービスによる開発の練習 第1回" } },
  { tag: "security", exam: "dva", practice: { setId: "dva-p2-01", label: "セキュリティ（DVA）の練習 第1回" } },
  { tag: "cloud", exam: "dva", practice: { setId: "dva-p3-01", label: "テストとデプロイの練習 第1回" } },

  /* ---- AWS 認定 AI Business Strategist（4つの分野） ---- */
  { tag: "ai", exam: "aib", practice: { setId: "aib-p1-01", label: "AI の基礎とリテラシーの練習 第1回" } },
  { tag: "business", exam: "aib", practice: { setId: "aib-p2-01", label: "AI 戦略とビジネス価値の創造の練習 第1回" } },

  /* ---- 共通テスト 情報Ⅰ（論点ごとの練習。論点の名前は joho1-core の topics.ts） ---- */
  { tag: "programming", exam: "joho1", practice: { setId: "j1-t-P01-01", label: "配列と添字の練習" } },
  { tag: "algorithm", exam: "joho1", practice: { setId: "j1-t-P05-01", label: "トレース（変数の値を表にして手で追う）の練習" } },
  { tag: "data", exam: "joho1", practice: { setId: "j1-t-A02-01", label: "箱ひげ図と四分位数の練習" } },
  { tag: "network", exam: "joho1", practice: { setId: "j1-t-N03-01", label: "IPv4とIPv6の練習" } },
  { tag: "security", exam: "joho1", practice: { setId: "j1-t-S01-01", label: "情報セキュリティの3要素の練習" } },

  /* ---- 高校生物（生物基礎） ---- */
  { tag: "biology", exam: "bio", practice: { setId: "bio-kiso-c1-01", label: "第1章 生物の特徴 練習 第1回" } },
];

/**
 * 試験の全体を説明する記事（各アプリの「〜とは？」の記事）。題名は各アプリの記事の一覧と同じ。
 * recommendNext が、練習や次の試験が足りないときに「試験のしくみを確かめる」記事として出す。
 */
export const OVERVIEW_ARTICLES: Readonly<Partial<Record<ExamId, { slug: string; title: string }>>> = {
  fe: { slug: "kamoku-b-overview", title: "基本情報 科目Bとは？ 試験の形式・出題範囲・合格の条件" },
  sc: { slug: "sc-overview", title: "情報処理安全確保支援士試験とは？科目・合格基準・合格率と難易度" },
  clf: { slug: "clf-overview", title: "AWS 認定 クラウドプラクティショナー（CLF-C02）とは？ 試験の形式・4つの分野・合格点・受け方" },
  aif: { slug: "aif-overview", title: "AWS 認定 AI プラクティショナー（AIF-C01）とは？ 試験の形式・出題範囲・合格点" },
  saa: {
    slug: "saa-overview",
    title: "AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）とは？ 試験の形式・4つの分野・合格点・受け方",
  },
  dva: { slug: "dva-overview", title: "AWS 認定 デベロッパー アソシエイト（DVA-C03）とは？ 試験の形式・4つの分野・合格点・受け方" },
  aib: { slug: "aib-overview", title: "AWS 認定 AI Business Strategist（AIB-C01）とは？ 対象の人・試験の形式・4つの分野・合格点" },
  joho1: { slug: "joho1-overview", title: "共通テスト「情報Ⅰ」とは？ 試験の日程・時間・配点と大問の形" },
  bio: { slug: "kyotsu-kiso-overview", title: "共通テスト「生物基礎」とは？ 試験時間・配点・出題の形と分野" },
};
