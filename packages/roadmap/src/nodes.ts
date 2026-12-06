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
export type CategoryId = "ipa" | "cloud-ai" | "business" | "kyotsu";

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
 * 公開中の試験が1つもない分野（今は business）は、トップに出ません（入口の groupExamsByCategory が外す）。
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
    title: "AWS 認定（クラウド・AI）",
    goal: "AWS 認定をとりたい",
    lead: "クラウドと AI の知識や、AI をビジネスで生かす判断力を確かめる AWS の資格です。どれも本番と同じ問題数の模擬試験があり、無料の登録をすると結果が記録に残ります（ほかの IT の資格と同じアカウント）。",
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
 * 試験の id。公開中の試験は、アプリの URL のサブドメインと同じ（fe → fe.study-shiken.com）。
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
  | "sme";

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
};

/** 予定の試験。名前と分野と目安だけ持ち、URL は持たない（画面に出さないため） */
export type PlannedExamNode = ExamNodeBase & { status: "planned" };

/**
 * 試験1つ。status で「公開中」と「予定」を分ける。
 * このように「ある項目の値で、ほかに持つ項目が変わる型」を、TypeScript では判別可能な共用体（discriminated union）といいます。
 * if (node.status === "live") と確かめたあとは、node.url を使ってよい、と型チェックが分かってくれます。
 */
export type ExamNode = LiveExamNode | PlannedExamNode;

/**
 * 試験の一覧。公開中の試験は、入口のトップのカードの並び順（分野の中での順）でもある。
 * AWS 認定は、おすすめの順番（path）と同じ順で、その後ろに AI Business Strategist。
 */
export const NODES: readonly ExamNode[] = [
  {
    id: "fe",
    name: "基本情報技術者試験 科目B",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://fe.study-shiken.com",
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
  },
  /*
    情報処理安全確保支援士 科目A-2（2026-12-05）。新制度（2027年度〜）の科目A-2 と同じ 25問・35分。
    今の制度の午前Ⅱと範囲が同じ（docs/research/sc/official-facts.md 1章）。重点分野はセキュリティとネットワーク（レベル4）。
  */
  {
    id: "sc",
    name: "情報処理安全確保支援士 科目A-2",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://sc.study-shiken.com",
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
  },
  {
    id: "clf",
    name: "AWS 認定 クラウドプラクティショナー",
    sub: "AWS 認定（CLF-C02）",
    url: "https://clf.study-shiken.com",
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
  },
  {
    id: "aif",
    name: "AWS 認定 AI プラクティショナー",
    sub: "AWS 認定（AIF-C01）",
    url: "https://aif.study-shiken.com",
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
  },
  {
    id: "saa",
    name: "AWS 認定 ソリューションアーキテクト アソシエイト",
    sub: "AWS 認定（SAA-C03）",
    url: "https://saa.study-shiken.com",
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
  },
  /*
    AI Business Strategist（2026-12-03）。ベータ試験の最中なので、問題数・時間はベータ試験の値（85問・170分）。
    技術の試験ではなく、AI の使い道・戦略・ガバナンスをビジネスの立場で判断する認定。
  */
  {
    id: "aib",
    name: "AWS 認定 AI Business Strategist",
    sub: "AWS 認定（AIB-C01）",
    url: "https://aib.study-shiken.com",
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
  },
  /*
    共通テスト（2026-11-29 に公開）。高校生（16歳未満を含む）が使うため、「ゲストだけ」で公開している
    （登録・ログインなし。記録はその端末の中だけ。docs/spec/11-biology.md・12-joho1.md）。
  */
  {
    id: "joho1",
    name: "共通テスト 情報Ⅰ",
    sub: "大学入学共通テスト「情報Ⅰ」",
    url: "https://joho1.study-shiken.com",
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
    url: "https://bio.study-shiken.com",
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
    G検定は AWS 認定ではない（実施は JDLA）ので、公開するときは分野の見出し（cloud-ai の「AWS 認定」）を見直す。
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
    id: "g-kentei",
    name: "G検定（ジェネラリスト検定）",
    status: "planned",
    category: "cloud-ai",
    level: 2,
    tags: ["ai", "data"],
  },
  {
    id: "sme",
    name: "中小企業診断士",
    status: "planned",
    category: "business",
    level: 4,
    tags: ["business"],
  },
];

/* ---------------------------------------------------------------- 読み出しの関数 */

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
