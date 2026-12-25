/*
  ================================================================
  試験の地図の「点」：試験（ExamNode）と分野（Category）
  ================================================================
  スタディしけんで扱う試験と、これから扱う予定の試験の一覧です（docs/spec/17-growth.md 5-2。G-2）。
  入口（apps/portal）のトップの「試験を選ぶ」カード・分野のまとまり・おすすめの順番（path）は、
  もともと apps/portal/src/lib/exams.ts にあった中身を、2026-12-06 にここへ移したものです。
  入口の exams.ts は、ここから読んで今までと同じ形（EXAMS・EXAM_CATEGORIES）に直して使います。

  ■ なぜ入口から外へ出したか
    試験をまたいだ「次のステップ」（edges.ts・recommend.ts）は、入口だけでなく、
    各試験のアプリ（記事の最後・結果の画面）でも使います（G-4）。
    試験の一覧が入口の中にあると、ほかのアプリから読めないので、どのアプリからも読める
    パッケージ（npm workspaces の packages/）に置きました。
    ※ workspaces ＝ 1つのリポジトリの中の複数のパッケージを、npm がまとめて扱うしくみ。

  ■ 試験を足すとき
    ・公開する試験 … NODES に status: "live" で1件足す（url・カードの文言も書く）。edges.ts に道を数件足す。
    ・予定の試験 … NODES に status: "planned" で、名前と分野と目安だけ足す（url は持たない）。
      planned の試験は、画面にも「次のステップ」にも出ません（公開の時期を約束しないため。10-multi-exam.md 9-15）。
    ・新しい分野が要る（例：語学・簿記）… CATEGORIES に1件足してから、NODES に足す。

  ■ ここに置かないもの
    分野の色（Tailwind CSS のクラスの名前）は、入口の exams.ts に残しています。
    Tailwind は「そのアプリが読むファイルの中の文字」からクラスを見つけて CSS を作るため、
    このパッケージに書くと、入口の設定（@source）を足さない限り CSS が作られず、色が消えるからです。
    また、このパッケージは見た目に頼らない「純粋なデータとロジック」にしておきたい、という理由もあります。
*/

import type { Tag } from "./topics";

/* ---------------------------------------------------------------- 分野 */

/** 分野の id（ページの中の移動先 #cat-<id> にも使うので、一度決めたら変えない） */
export type CategoryId = "ipa" | "cloud-ai" | "programming" | "business" | "kyotsu";

/**
 * 分野（カテゴリー）。トップでは、分野ごとに見出しを立てて試験のカードをまとめる。
 * 試験は必ずどれか1つの分野に入る。
 */
export type Category = {
  /** 分野の短い名前 */
  id: CategoryId;
  /** 分野の見出し（例：情報処理技術者試験（国家試験）） */
  title: string;
  /** 「目的から選ぶ」の入口に出す、目的の言い方（例：IT の国家試験に合格したい） */
  goal: string;
  /** だれ向けか・使い方の違い（登録の要る・要らない）を1〜2文で */
  lead: string;
  /**
   * おすすめの順番（任意）。見出しの下に「A → B → C」の形で出す。
   * steps は試験の id と、試験の名前を短くした文字。note はその順をすすめる理由の1文。
   */
  path?: { steps: { examId: ExamId; label: string }[]; note: string };
};

/**
 * 分野（トップに出す順）。
 * 公開中の試験が1つもない分野は、トップに出ません（入口の groupExamsByCategory が外す）。
 */
export const CATEGORIES: readonly Category[] = [
  {
    id: "ipa",
    title: "情報処理技術者試験（国家試験）",
    goal: "IT の国家試験に合格したい",
    lead: "IPA が実施する国家試験です。無料の登録をすると結果が記録に残り、ほかの IT の資格と同じアカウントで使えます。",
  },
  {
    id: "cloud-ai",
    // 2026-12-13 に G検定（JDLA）を足したので、見出しを「AWS 認定」から「クラウド・AI の資格」にした（G検定の決定 Q8）
    title: "クラウド・AI の資格",
    goal: "クラウドや AI の資格をとりたい",
    lead: "クラウドと AI の知識や、AI をビジネスで生かす判断力を確かめる資格です（AWS 認定と G検定）。どれも本番と同じ問題数の模擬試験があり、無料の登録をすると結果が記録に残ります（ほかの IT の資格と同じアカウント）。",
    /*
      AWS の認定は「基礎レベル（Foundational）→ アソシエイト → プロフェッショナル」の順に難しくなります（AWS の認定のページの区分）。
      クラウドプラクティショナーと AI プラクティショナーはどちらも基礎レベルで、受ける順の決まりはありません。
      このサイトでは、クラウドの全体をつかんでから AI へ、最後に設計のアソシエイトへ、の順をすすめます。
      AI Business Strategist（AIB）はビジネスの立場の認定なので、この技術の段階の順には入れず、note の文で触れます
      （16-aws-aib.md の要確認 B）。
    */
    path: {
      steps: [
        { examId: "clf", label: "クラウドプラクティショナー" },
        { examId: "aif", label: "AI プラクティショナー" },
        { examId: "saa", label: "ソリューションアーキテクト アソシエイト" },
      ],
      note: "はじめての方は、基礎レベルの2つから。受ける順の決まりはないので、AI に関心があれば AI プラクティショナーからでも大丈夫です。AI の取り組みをビジネスの立場で進める方には、AI Business Strategist もあります。",
    },
  },
  {
    /*
      2026-12-15 に足した（Python 3 エンジニア認定実践試験。docs/spec/22-python-jissen.md 8章 Q4「新しい分野を作る」）。
      2026-12-15 に実践試験を公開したので、トップに出る。おすすめの順番（基礎試験 → 実践試験）は、基礎試験のサイトを作るまで書かない
      （path に書いた試験は画面に出るので、公開前の試験は書かない）。
    */
    id: "programming",
    title: "プログラミングの資格",
    goal: "プログラミングの資格をとりたい",
    lead: "プログラミング言語の書き方と標準ライブラリの使い方を確かめる資格です。本番と同じ問題数の模擬試験があり、無料の登録をすると結果が記録に残ります（ほかの IT の資格と同じアカウント）。",
  },
  {
    id: "business",
    title: "ビジネス・経営の資格",
    goal: "ビジネスや経営の資格をとりたい",
    lead: "経営やビジネスの知識を確かめる資格です。",
  },
  {
    id: "kyotsu",
    title: "大学入学共通テスト",
    goal: "共通テストの勉強をしたい",
    lead: "高校生向けです。登録しなくても、すべての問題を解けます（記録はその端末の中だけに残ります）。",
  },
];

/* ---------------------------------------------------------------- 試験 */

/**
 * 試験の id。公開中の試験は、アプリの URL の住所の頭と同じ（fe → study-shiken.com/fe。2026-12-21 までは fe.study-shiken.com）。
 * 文字の組み合わせを型にしておくと、edges.ts・topics.ts で id を書きまちがえたとき、型チェックで見つかる。
 */
export type ExamId =
  | "fe"
  | "sc"
  | "clf"
  | "aif"
  | "saa"
  | "aib"
  | "joho1"
  | "bio"
  // ここから下は予定（planned）
  | "ap"
  | "g-kentei"
  | "sme"
  // Python 3 エンジニア認定試験（2026-12-15）。pyj ＝ 実践試験（cert-core の試験の ID と同じ）、python-kiso ＝ 基礎試験
  | "pyj"
  | "python-kiso"
  // AWS 認定 デベロッパー アソシエイト（2026-12-21。cert-core の試験の ID と同じ。docs/spec/25-aws-dva.md）
  | "dva";

/**
 * やさしい順の目安（1〜4）。このサイトの中で「どれから始めると無理がないか」を並べるための、おおまかな目安です。
 *   IPA の試験は、IPA の共通キャリア・スキルフレームワークのレベル（基本情報＝2、応用情報＝3、支援士＝4）に合わせた。
 *   AWS 認定は、基礎レベル（Foundational）＝1、アソシエイト＝3 とした。
 *   それ以外（共通テスト・AIB・G検定・中小企業診断士）は、試験の対象の人から決めた、このサイトの目安。
 * 公式の難易度の比較ではないので、画面に数字のまま出すときは「目安」と書く。
 */
export type Level = 1 | 2 | 3 | 4;

/** 試験の共通の項目（公開中・予定のどちらにもある） */
type ExamNodeBase = {
  id: ExamId;
  /** 試験の名前（公式の名前。カードの見出しや「次のステップ」の題に使う） */
  name: string;
  /** 入る分野 */
  category: CategoryId;
  /** やさしい順の目安 */
  level: Level;
  /** 試験の範囲にある話題（topics.ts の Tag）。記事のタグや、ほかの試験との重なりを見るのに使う */
  tags: Tag[];
};

/**
 * 「対応」の札（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2・3章）。
 * このサイトの問題が、どの版・どの形式の試験に合わせて作ってあるかを、入口のカードと各サイトのトップに出します。
 *
 * ■ 決まり（計画書 20 の D4・D5）
 *   - 「最新」「完全対応」とは書かない（いつまで正しいか言えないため）。
 *   - 札ごとに、確かめた日（checkedOn）と出典（一次資料＝試験を行う団体の公式のページ）を必ず持つ。
 *   - 確かめた日から 92日（約3か月）を過ぎると、単体テスト（roadmap.test.ts）が失敗する。
 *     試験の版が変わったのに札だけ古いまま、ということを防ぐため、3か月ごとに出典を開き直して日付を書きかえる。
 *   - 一次資料で確かめられない札は付けない（共通テストの情報Ⅰ・生物は、札を付けない）。
 */
export type Coverage = {
  /** 札の文（短く。例：「試験 CLF-C02 に対応」） */
  label: string;
  /** 札の下に小さく出す注（何に合わせているか、どこが決まっていないか） */
  note: string;
  /** 出典を開いて確かめた日（"2026-12-06" の形。日本の日付） */
  checkedOn: string;
  /** 出典（公式のページの名前と URL。1つ以上） */
  sources: { title: string; url: string }[];
};

/** 公開中の試験。アプリの URL と、入口のカードの文言を持つ */
export type LiveExamNode = ExamNodeBase & {
  status: "live";
  /** アプリの URL（https://<id>.study-shiken.com） */
  url: string;
  /** 試験の名前の補足（実施団体・試験の区分など） */
  sub: string;
  /** カードの上に小さく出す、使い方の目安の短い印（2つまで。例：「登録なしで一部の回を解ける」） */
  badges: string[];
  /** できることの短い説明（箇条書き。カードをそろえるため3つにする） */
  features: string[];
  /** 「対応」の札（任意。上の Coverage の決まり。付けない試験は書かない） */
  coverage?: Coverage;
};

/** 予定の試験。名前と分野と目安だけ持ち、URL は持たない（画面に出さないため） */
export type PlannedExamNode = ExamNodeBase & { status: "planned" };

/**
 * 試験1つ。status で「公開中」と「予定」を分ける。
 * このように「ある項目の値で、ほかに持つ項目が変わる型」を、TypeScript では判別可能な共用体（discriminated union）といいます。
 * if (node.status === "live") と確かめたあとは、node.url を使ってよい、と型チェックが分かってくれます。
 */
export type ExamNode = LiveExamNode | PlannedExamNode;

/** 札を確かめた日（2026-12-06 に、下の出典をすべて開き直して確かめた） */
const CHECKED_ON = "2026-12-06";

/*
  出典の URL（どれも試験を行う団体の公式のページ）。
  AWS は「認定のページ」（問題数・時間・ベータかどうか）と「試験ガイド」（試験コード・分野と配点・合格スコア）の2つ。
  IPA は試験区分のページ・試験要綱・新制度の検討状況のページ。
*/
const IPA_FE_PAGE = { title: "IPA 基本情報技術者試験（試験区分のページ）", url: "https://www.ipa.go.jp/shiken/kubun/fe.html" };
const IPA_YOUKOU = { title: "IPA 試験要綱 Ver.5.6（PDF）", url: "https://www.ipa.go.jp/shiken/syllabus/rcu1hd00000141gq-att/youkou_ver5_6.pdf" };
const IPA_SYLLABUS = { title: "IPA 試験要綱・シラバスについて", url: "https://www.ipa.go.jp/shiken/syllabus/gaiyou.html" };
const IPA_NEW_SYSTEM = {
  title: "IPA 情報処理技術者試験及び情報処理安全確保支援士試験の見直しの検討状況について",
  url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html",
};

/**
 * AWS 認定の札の出典（認定のページと試験ガイドの2つ）を作る。
 *
 * @param certSlug 認定のページの URL の最後（例："certified-cloud-practitioner"）
 * @param guideSlug 試験ガイドの URL の中の名前（例："cloud-practitioner-02"）
 * @returns 出典の並び
 */
function awsSources(certSlug: string, guideSlug: string): Coverage["sources"] {
  return [
    { title: "AWS 認定の公式ページ", url: `https://aws.amazon.com/jp/certification/${certSlug}/` },
    { title: "AWS の試験ガイド", url: `https://docs.aws.amazon.com/ja_jp/aws-certification/latest/${guideSlug}/${guideSlug}.html` },
  ];
}

/**
 * 試験の一覧。公開中の試験は、入口のトップのカードの並び順（分野の中での順）でもある。
 * AWS 認定は、おすすめの順番（path）と同じ順で、その後ろに AI Business Strategist。
 */
export const NODES: readonly ExamNode[] = [
  {
    id: "fe",
    name: "基本情報技術者試験 科目B",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://study-shiken.com/fe", // 2026-12-21 に fe.study-shiken.com から移した（docs/spec/23-path-migration.md の PM-4）
    status: "live",
    category: "ipa",
    level: 2,
    tags: ["algorithm", "programming", "security"],
    badges: ["登録なしで一部の回を解ける", "国家試験"],
    features: [
      "本番の CBT に近い画面の模擬試験（20問・100分）と練習",
      "分野と難易度を選んで1問ずつ解ける",
      "擬似言語をブラウザで動かして、トレース表を確かめられる",
    ],
    // 試験区分のページで「科目B：20問・100分・多肢選択式」、試験要綱 Ver.5.6 で「1,000点満点で600点・IRT」を確かめた
    coverage: {
      label: "科目B（20問・100分）の今の形式",
      note: "IPA の試験要綱 Ver.5.6 の科目B に合わせています。",
      checkedOn: CHECKED_ON,
      sources: [IPA_FE_PAGE, IPA_YOUKOU],
    },
  },
  /*
    情報処理安全確保支援士 科目A-2（2026-12-05）。新制度（2027年度〜）の科目A-2 と同じ 25問・35分。
    今の制度の午前Ⅱと範囲が同じ（docs/research/sc/official-facts.md 1章）。重点分野はセキュリティとネットワーク（レベル4）。
  */
  {
    id: "sc",
    name: "情報処理安全確保支援士 科目A-2",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://study-shiken.com/sc",
    status: "live",
    category: "ipa",
    level: 4,
    tags: ["security", "network", "database"],
    badges: ["科目A-2", "第1回は登録なしで解ける"],
    features: [
      "新しい試験制度の科目A-2 と同じ25問・35分の模擬試験",
      "7つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。表やコードを読む問題も",
    ],
    /*
      新制度の科目A-2 は「25問・35分」（検討状況のページ）。ただし新制度は「予定」で、ページにも「現時点での検討状況」とあるので、
      「新制度に対応」とは書かない（計画書 20 の D4）。範囲は、今の科目A-2 のシラバス追補版 Ver.4.0（試験要綱・シラバスのページ）に合わせている。
      新制度の支援士のシラバス案 Ver.0.1（2026-08-31 掲載。新試験制度のシラバス案のページ）は、まだ「案」なので、注は「IPA が検討中」とする。
    */
    coverage: {
      label: "新制度（2027年度〜・予定）の科目A-2 と同じ25問・35分",
      note: "範囲は、今の科目A-2（シラバス追補版 Ver.4.0）に合わせています。新制度の内容は、IPA が検討中です。",
      checkedOn: CHECKED_ON,
      sources: [IPA_NEW_SYSTEM, IPA_SYLLABUS],
    },
  },
  {
    id: "clf",
    name: "AWS 認定 クラウドプラクティショナー",
    sub: "AWS 認定（CLF-C02）",
    url: "https://study-shiken.com/clf", // 2026-12-20 に clf.study-shiken.com から移した（docs/spec/23-path-migration.md の PM-2）
    status: "live",
    category: "cloud-ai",
    level: 1,
    tags: ["cloud", "security"],
    badges: ["基礎レベル", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・90分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。マイページで苦手な分野が分かる",
    ],
    coverage: {
      label: "試験 CLF-C02 に対応",
      note: "試験ガイドの4分野と配点に合わせています。",
      checkedOn: CHECKED_ON,
      sources: awsSources("certified-cloud-practitioner", "cloud-practitioner-02"),
    },
  },
  {
    id: "aif",
    name: "AWS 認定 AI プラクティショナー",
    sub: "AWS 認定（AIF-C01）",
    url: "https://study-shiken.com/aif",
    status: "live",
    category: "cloud-ai",
    level: 1,
    tags: ["ai", "cloud", "security"],
    badges: ["基礎レベル", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・90分の模擬試験",
      "5つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。マイページで苦手な分野が分かる",
    ],
    coverage: {
      label: "試験 AIF-C01 に対応",
      note: "試験ガイドの5分野と配点に合わせています。",
      checkedOn: CHECKED_ON,
      sources: awsSources("certified-ai-practitioner", "ai-practitioner-01"),
    },
  },
  {
    id: "saa",
    name: "AWS 認定 ソリューションアーキテクト アソシエイト",
    sub: "AWS 認定（SAA-C03）",
    url: "https://study-shiken.com/saa",
    status: "live",
    category: "cloud-ai",
    level: 3,
    tags: ["cloud", "security", "network"],
    badges: ["アソシエイト", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・130分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。構成を選ぶ問題やポリシーの読み取りも",
    ],
    coverage: {
      label: "試験 SAA-C03 に対応",
      note: "試験ガイドの4分野と配点に合わせています。",
      checkedOn: CHECKED_ON,
      sources: awsSources("certified-solutions-architect-associate", "solutions-architect-associate-03"),
    },
  },
  /*
    AWS 認定 デベロッパー アソシエイト（DVA-C03。2026-12-21 に足した。docs/spec/25-aws-dva.md）。
    同じ日に問題 451問がそろい、開発者の「DVA を本番に出して」で公開した（live）。
    やさしさの目安は、SAA と同じアソシエイト（3）。
  */
  {
    id: "dva",
    name: "AWS 認定 デベロッパー アソシエイト",
    sub: "AWS 認定（DVA-C03）",
    url: "https://study-shiken.com/dva",
    status: "live",
    category: "cloud-ai",
    level: 3,
    tags: ["cloud", "programming", "security"],
    badges: ["アソシエイト", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・130分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。コードやログを読む問題も",
    ],
    coverage: {
      label: "試験 DVA-C03 に対応",
      note: "試験ガイドの4分野と配点に合わせています。",
      checkedOn: CHECKED_ON,
      sources: awsSources("certified-developer-associate", "developer-associate-03"),
    },
  },
  /*
    AI Business Strategist（2026-12-03）。ベータ試験の最中なので、問題数・時間はベータ試験の値（85問・170分）。
    技術の試験ではなく、AI の使い道・戦略・ガバナンスをビジネスの立場で判断する認定。
  */
  {
    id: "aib",
    name: "AWS 認定 AI Business Strategist",
    sub: "AWS 認定（AIB-C01）",
    url: "https://study-shiken.com/aib",
    status: "live",
    category: "cloud-ai",
    level: 2,
    tags: ["ai", "business"],
    // 目安の印は2つまで（カードをそろえる決まり）なので、区分とベータを1つにまとめた
    badges: ["Business・ベータ試験中", "第1回は登録なしで解ける"],
    features: [
      "AI の使い道・戦略・ガバナンスを判断する、ビジネスの立場の人向け",
      "ベータ試験と同じ85問・170分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ。全問に解説",
    ],
    // 認定のページは「ベータ試験・85問・170分」。試験ガイドの時間（130分）は標準版のもの（AIB の決定 2026-12-03）
    coverage: {
      label: "ベータ試験（AIB-C01）と同じ85問・170分",
      note: "標準版の問題数・時間は、発表があってから合わせます。",
      checkedOn: CHECKED_ON,
      sources: awsSources("certified-ai-business-strategist", "ai-business-strategist-01"),
    },
  },
  /*
    G検定（2026-12-13 に公開。docs/spec/21-g-kentei.md の GK-6）。実施は JDLA（日本ディープラーニング協会）で、AWS 認定ではない。
    このサイトは JDLA とは関係のない非公式の演習サイトなので、カードの文でも公式に見える言い方をしない。
    道の ID は "g-kentei"、記録・API の ID は "gk"（読みかえは mypage-format.ts と packages/cert-ui の exam-ids.ts）。
    第1弾は模擬試験1回（145問・100分）と分野別の練習。2回めは第2弾（GK-7）で足す。
  */
  {
    id: "g-kentei",
    name: "G検定（ジェネラリスト検定）",
    sub: "JDLA の G検定（非公式の演習サイト）",
    url: "https://study-shiken.com/gkentei",
    status: "live",
    category: "cloud-ai",
    level: 2,
    tags: ["ai", "data"],
    badges: ["シラバス 第1.4版", "第1回は登録なしで解ける"],
    features: [
      "オンライン試験と同じ145問・100分の模擬試験",
      "10の分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。法律と倫理、数理・統計の計算も",
    ],
    coverage: {
      label: "シラバス（G2024#6～ 第1.4版）に対応",
      note: "このサイトは JDLA とは関係のない、個人の非公式な演習サイトです。合格基準と配点は公開されていません。",
      checkedOn: "2026-12-13",
      sources: [
        { title: "JDLA G検定とは（公式のページ）", url: "https://www.jdla.org/certificate/general/" },
        {
          title: "JDLA G検定の試験出題範囲（シラバス）",
          url: "https://www.jdla.org/download/g%e6%a4%9c%e5%ae%9a%e3%81%ae%e8%a9%a6%e9%a8%93%e5%87%ba%e9%a1%8c%e7%af%84%e5%9b%b2-%ef%bc%88%e3%82%b7%e3%83%a9%e3%83%90%e3%82%b9%ef%bc%89g20246%ef%bd%9ev1-4/",
        },
      ],
    },
  },
  /*
    共通テスト（2026-11-29 に公開）。高校生（16歳未満を含む）が使うため、「ゲストだけ」で公開している
    （登録・ログインなし。記録はその端末の中だけ。docs/spec/11-biology.md・12-joho1.md）。
  */
  {
    id: "joho1",
    name: "共通テスト 情報Ⅰ",
    sub: "大学入学共通テスト「情報Ⅰ」",
    url: "https://study-shiken.com/joho1", // 2026-12-21 に joho1.study-shiken.com から移した（PM-4）
    status: "live",
    category: "kyotsu",
    level: 1,
    tags: ["programming", "algorithm", "data", "network", "security"],
    badges: ["登録なし", "60分・100点"],
    features: [
      "本番と同じ形の模擬試験と、論点ごとの短い練習",
      "マークの解答欄で、提出するとすぐに採点と解説",
      "用語を覚えるカードと4択のクイズ",
    ],
  },
  {
    id: "bio",
    name: "高校生物（生物基礎）",
    sub: "大学入学共通テスト「生物基礎」・定期テスト",
    url: "https://study-shiken.com/bio", // 2026-12-21 に bio.study-shiken.com から移した（PM-4）
    status: "live",
    category: "kyotsu",
    level: 1,
    tags: ["biology"],
    badges: ["登録なし", "定期テストにも"],
    features: [
      "共通テストの形の模擬試験と、章ごとの練習",
      "グラフ・実験・図の読み取りの問題に、くわしい解説",
      "用語を覚えるカードと4択のクイズ",
    ],
  },
  /*
    ここから下は予定の試験（開発者が 2026-11-29 に「今後増やす予定」として挙げたものと、基本情報の次の段の応用情報）。
    名前と分野と目安だけ。画面にも「次のステップ」にも出しません。
    （G検定もここにあったが、2026-12-13 に公開したので上の公開中の試験に移した）
  */
  {
    id: "ap",
    name: "応用情報技術者試験",
    status: "planned",
    category: "ipa",
    level: 3,
    tags: ["algorithm", "security", "network", "database", "business"],
  },
  {
    id: "sme",
    name: "中小企業診断士",
    status: "live",
    url: "https://study-shiken.com/sme",
    sub: "第1次試験（7科目）",
    badges: ["各科目の練習第1回・2026年度は登録不要", "解説つき"],
    features: [
      "科目・分野・難易度を選んで練習できる3,500問",
      "2007〜2026年度の過去問4,738問を年度別・科目別に出題",
      "ログインすると解答履歴が保存され、別の端末でも誤答を復習できる",
    ],
    category: "business",
    level: 4,
    tags: ["business"],
  },
  /*
    Python 3 エンジニア認定試験（2026-12-15。docs/spec/22-python-jissen.md）。
    実践試験は 2027-01 に公開する予定（PY-6）。基礎試験は道（基礎 → 実践）の手前として置くだけで、作る予定はまだない。
    やさしさの目安：基礎試験は文法の入門（2）、実践試験は標準ライブラリまで（3）。このサイトの目安で、公式の比較ではない。
  */
  {
    id: "python-kiso",
    name: "Python 3 エンジニア認定基礎試験",
    status: "planned",
    category: "programming",
    level: 2,
    tags: ["programming"],
  },
  /*
    実践試験は 2026-12-15 に公開した（開発者の「検索・入口のカードも出して」。docs/spec/22-python-jissen.md の PY-6）。
    実施は Pythonエンジニア育成推進協会で，このサイトは協会とは関係のない非公式の演習サイトなので，カードの文でも公式に見える言い方をしない。
    道の ID も記録・API の ID も "pyj"（読みかえは要らない）。第1弾は模擬試験2回（40問・75分）と分野別の練習。
  */
  {
    id: "pyj",
    name: "Python 3 エンジニア認定実践試験",
    sub: "Python 3 実践試験（非公式の演習サイト）",
    url: "https://study-shiken.com/python-jissen",
    status: "live",
    category: "programming",
    level: 3,
    tags: ["programming", "data"],
    badges: ["Python 3.14", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ40問・75分の模擬試験（章ごとの問題数も公式どおり）",
      "コードの出力・空欄・エラーを選ぶ問題。答えは Python 3.14 で実行して確かめた",
      "全問に解説。本番の CBT に近いマーカー・メモの道具つき",
    ],
    coverage: {
      label: "2026年12月からの出題範囲（主教材の改訂新版）に対応",
      note: "このサイトは Pythonエンジニア育成推進協会・Python Software Foundation（PSF）とは関係のない、個人の非公式な演習サイトです。",
      checkedOn: "2026-12-15",
      sources: [{ title: "Python 3 エンジニア認定実践試験（公式のページ）", url: "https://www.pythonic-exam.com/exam/jissen" }],
    },
  },
];

/* ---------------------------------------------------------------- 読み出しの関数 */

/**
 * 札を確かめた日を、画面に出す形にする（"2026-12-06" → "2026年12月6日"）。
 * Date を通さずに文字を分けるのは、時差で前の日にずれないようにするため（"2026-12-06" を Date にすると UTC の 0 時になる）。
 *
 * @param checkedOn 確かめた日（"YYYY-MM-DD"）
 * @returns 「2026年12月6日」の形の文字
 */
export function formatCheckedOn(checkedOn: string): string {
  const [y, m, d] = checkedOn.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 公開中の試験か（型の絞り込みつき）。
 * 戻り値の型の `node is LiveExamNode` は「true を返したら、node は LiveExamNode だと思ってよい」と型チェックに伝える書き方（型ガード）。
 *
 * @param node 試験
 * @returns 公開中なら true
 */
export function isLive(node: ExamNode): node is LiveExamNode {
  return node.status === "live";
}

/**
 * 公開中の試験だけを、NODES の並びの順で返す。
 *
 * @returns 公開中の試験の配列
 */
export function liveNodes(): LiveExamNode[] {
  return NODES.filter(isLive);
}

/**
 * id から試験を探す。
 *
 * @param id 試験の id
 * @returns 試験。見つからなければ undefined（ExamId の型なら必ず見つかるが、外から来た文字のために残す）
 */
export function getNode(id: string): ExamNode | undefined {
  return NODES.find((n) => n.id === id);
}
