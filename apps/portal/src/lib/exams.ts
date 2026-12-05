/*
  ================================================================
  入口で選べる試験の一覧（トップの「試験を選ぶ」カードのデータ）
  ================================================================
  試験を足すときは、下の配列 EXAMS に1件足すだけで、トップのカードと sitemap に反映されます。

  ■ 分野（カテゴリー）で分ける（2026-11-29。開発者の依頼「これから様々な試験に対応して行く前提で入口ページを構成して」）
    試験が増えても入口が見やすいように、試験は必ずどれか1つの分野（EXAM_CATEGORIES）に入れます。
    トップは「目的から選ぶ」の入口 → 分野ごとのまとまり（見出し・だれ向けか・カード）の順に、
    この2つの配列から自動で作ります。
      ・新しい試験が、今ある分野に入る … EXAMS に1件足す（category にその分野の id）
      ・新しい分野が要る（例：語学・簿記）… EXAM_CATEGORIES に1件足してから、EXAMS に足す
    試験が1つもない分野は、トップに出しません（分野だけ先に作っておいても、画面には出ない）。

  ■ 2026-12-03 の組み直し（開発者の依頼「アプリの入口を今の試験対策のラインナップで再構成」）
    AWS 認定が3つ（クラウドプラクティショナー・AI プラクティショナー・ソリューションアーキテクト アソシエイト）になったので、
    「クラウド・AI の資格」の分野を「AWS 認定」として見せ、受ける順（基礎レベル → アソシエイト）に並べ替えました。
    分野には「おすすめの順番」（path）を持てるようにし、どれから受けるか迷う人が、カードを見る前に分かるようにします。
    分野の id（cloud-ai）は、ページの中の移動先（#cat-cloud-ai）や外からのリンクが変わらないよう、そのままにしています。

  ■ 2026-12-03 に AI Business Strategist（AIB）を足した（docs/spec/16-aws-aib.md）
    AIB は技術の試験ではなく「AI の使い道・戦略・ガバナンスをビジネスの立場で判断する」認定（区分は Business）なので、
    おすすめの順番（CLF → AIF → SAA。技術の段階の順）には入れず、同じ分野の最後にカードを並べ、順番の説明の文で触れます
    （16-aws-aib.md の要確認 B。開発者の決定が出るまでの扱い）。

  ■ 2026-12-05 に情報処理安全確保支援士（SC）の科目A-2 を足した（docs/spec/15-sc.md 9章）
    IPA の国家試験なので、分野 ipa（情報処理技術者試験）の、基本情報の横に並べます（15-sc.md 1章の前提）。

  ■ 公開中と準備中
    status が "open" の試験だけ、カードからアプリへリンクします。
    "preparing"（準備中）の試験は、リンクを出さずに「準備中」の印を出します。
    AWS AI プラクティショナーは、2026-11-29 に公開中にしました（開発者の決定。docs/spec/10-multi-exam.md の MX-9）。
*/

/** 試験の公開の状態 */
export type ExamStatus = "open" | "preparing";

/**
 * 分野（カテゴリー）。トップでは、分野ごとに見出しを立てて試験のカードをまとめる。
 * 色のクラス（accent）は、Tailwind がこのファイルから文字のまま見つけて CSS を作るので、
 * "border-t-" + 色 のように組み立てず、クラスの名前をそのまま書く。
 */
export type ExamCategory = {
  /** 分野の短い名前（ページの中の移動先 #cat-<id> に使う） */
  id: string;
  /** 分野の見出し（例：IT の資格試験） */
  title: string;
  /** 「目的から選ぶ」の入口に出す、目的の言い方（例：IT の資格をとりたい） */
  goal: string;
  /** だれ向けか・使い方の違い（登録の要る・要らない）を1〜2文で */
  lead: string;
  /** 分野の色（カードの上の線・見出しの左の線・印の枠と文字）。色だけで分けず、見出しの文字でも分ける */
  accent: { cardTop: string; headLeft: string; chip: string };
  /**
   * おすすめの順番（任意）。見出しの下に「A → B → C」の形で出す。
   * steps は試験の id（EXAMS の id）か、試験の名前を短くした文字。note はその順をすすめる理由の1文。
   */
  path?: { steps: { examId: string; label: string }[]; note: string };
};

/**
 * 分野（トップに出す順）。
 * 2026-11-29 時点で、これから足す予定の試験（開発者の予定）と、入れる分野：
 *   情報処理技術者試験 … 情報処理安全確保支援士
 *   クラウド・AI の資格 … AWS 認定 クラウドプラクティショナー、ソリューションアーキテクト アソシエイト、G検定
 *   ビジネス・経営の資格 … 中小企業診断士
 * 試験がまだない分野は、トップに出ません（groupExamsByCategory が外す）。
 * 予定の試験の名前は、公開の時期を約束しないよう、公開するまで画面には出しません。
 */
export const EXAM_CATEGORIES: ExamCategory[] = [
  {
    id: "ipa",
    title: "情報処理技術者試験（国家試験）",
    goal: "IT の国家試験に合格したい",
    lead: "IPA が実施する国家試験です。無料の登録をすると結果が記録に残り、ほかの IT の資格と同じアカウントで使えます。",
    accent: { cardTop: "border-t-navy", headLeft: "border-l-navy", chip: "border-navy text-navy" },
  },
  {
    id: "cloud-ai",
    title: "AWS 認定（クラウド・AI）",
    goal: "AWS 認定をとりたい",
    lead: "クラウドと AI の知識や、AI をビジネスで生かす判断力を確かめる AWS の資格です。どれも本番と同じ問題数の模擬試験があり、無料の登録をすると結果が記録に残ります（ほかの IT の資格と同じアカウント）。",
    accent: { cardTop: "border-t-cat-cloud", headLeft: "border-l-cat-cloud", chip: "border-cat-cloud text-cat-cloud" },
    /*
      AWS の認定は「基礎レベル（Foundational）→ アソシエイト → プロフェッショナル」の順に難しくなります（AWS の認定のページの区分）。
      クラウドプラクティショナーと AI プラクティショナーはどちらも基礎レベルで、受ける順の決まりはありません。
      このサイトでは、クラウドの全体をつかんでから AI へ、最後に設計のアソシエイトへ、の順をすすめます。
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
    accent: { cardTop: "border-t-cat-biz", headLeft: "border-l-cat-biz", chip: "border-cat-biz text-cat-biz" },
  },
  {
    id: "kyotsu",
    title: "大学入学共通テスト",
    goal: "共通テストの勉強をしたい",
    lead: "高校生向けです。登録しなくても、すべての問題を解けます（記録はその端末の中だけに残ります）。",
    accent: { cardTop: "border-t-ok", headLeft: "border-l-ok", chip: "border-ok text-ok" },
  },
];

/** 入口のカード1枚分の試験の情報 */
export type ExamEntry = {
  /** 試験の短い名前（URL のサブドメインと同じ。"fe"・"aif"） */
  id: string;
  /** 試験の名前（カードの見出し） */
  name: string;
  /** 試験の名前の補足（実施団体・試験の区分など） */
  sub: string;
  /** 入る分野（EXAM_CATEGORIES の id） */
  category: string;
  /** 使い方の目安の短い印（2つまで。例：「登録なしで一部解ける」）。カードの上に小さく出す */
  tags: string[];
  /** アプリの URL（公開前でも、公開したときの URL を書いておく） */
  url: string;
  /** 公開の状態 */
  status: ExamStatus;
  /** できることの短い説明（箇条書き。カードをそろえるため3つにする） */
  features: string[];
};

/** 選べる試験（並びの順にカードを出す。AWS 認定は、おすすめの順番〈path〉と同じ順で、その後ろに AI Business Strategist） */
export const EXAMS: ExamEntry[] = [
  {
    id: "fe",
    name: "基本情報技術者試験 科目B",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://fe.study-shiken.com",
    status: "open",
    category: "ipa",
    tags: ["登録なしで一部の回を解ける", "国家試験"],
    features: [
      "本番の CBT に近い画面の模擬試験（20問・100分）と練習",
      "分野と難易度を選んで1問ずつ解ける",
      "擬似言語をブラウザで動かして、トレース表を確かめられる",
    ],
  },
  /*
    情報処理安全確保支援士 科目A-2（2026-12-05。開発者の指示「情報処理安全確保支援士の問題作成とデプロイを進めて」）。
    新制度（2027年度〜）の科目A-2 と同じ 25問・35分。今の制度の午前Ⅱと範囲が同じ（docs/research/sc/official-facts.md 1章）。
    ゲストの範囲はほかの試験と同じ（模擬試験の第1回と、各分野の練習の第1回。15-sc.md 1章 Q6）。
  */
  {
    id: "sc",
    name: "情報処理安全確保支援士 科目A-2",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://sc.study-shiken.com",
    status: "open",
    category: "ipa",
    tags: ["科目A-2", "第1回は登録なしで解ける"],
    features: [
      "新しい試験制度の科目A-2 と同じ25問・35分の模擬試験",
      "7つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。表やコードを読む問題も",
    ],
  },
  /*
    AWS 認定 クラウドプラクティショナーは、2026-12-03 に公開中にしました（開発者の指示「クラウドプラクティショナーも公開する」。
    docs/spec/13-aws-clf-saa.md の AWS-11）。ゲストの範囲は AWS AI と同じ（模擬試験の第1回と、各分野の練習の第1回）。
  */
  {
    id: "clf",
    name: "AWS 認定 クラウドプラクティショナー",
    sub: "AWS 認定（CLF-C02）",
    url: "https://clf.study-shiken.com",
    status: "open",
    category: "cloud-ai",
    tags: ["基礎レベル", "第1回は登録なしで解ける"],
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
    status: "open",
    category: "cloud-ai",
    tags: ["基礎レベル", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・90分の模擬試験",
      "5つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。マイページで苦手な分野が分かる",
    ],
  },
  /*
    AWS 認定 ソリューションアーキテクト アソシエイトは、2026-12-03 に公開中にしました
    （開発者の指示「ソリューションアーキテクトアソシエイトも」）。ゲストの範囲は CLF と同じ。
  */
  {
    id: "saa",
    name: "AWS 認定 ソリューションアーキテクト アソシエイト",
    sub: "AWS 認定（SAA-C03）",
    url: "https://saa.study-shiken.com",
    status: "open",
    category: "cloud-ai",
    tags: ["アソシエイト", "第1回は登録なしで解ける"],
    features: [
      "本番と同じ65問・130分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。構成を選ぶ問題やポリシーの読み取りも",
    ],
  },
  /*
    AWS 認定 AI Business Strategist は、2026-12-03 に公開中にしました（開発者の指示「最優先でデプロイまで」。docs/spec/16-aws-aib.md）。
    ベータ試験の最中（2026-12-03 の時点）なので、問題数・時間はベータ試験の値（85問・170分）。ゲストの範囲は CLF と同じ。
    おすすめの順番（path）には入れていない（上の説明）。
  */
  {
    id: "aib",
    name: "AWS 認定 AI Business Strategist",
    sub: "AWS 認定（AIB-C01）",
    url: "https://aib.study-shiken.com",
    status: "open",
    category: "cloud-ai",
    // 目安の印は2つまで（カードをそろえる決まり）なので、区分とベータを1つにまとめた
    tags: ["Business・ベータ試験中", "第1回は登録なしで解ける"],
    features: [
      "AI の使い道・戦略・ガバナンスを判断する、ビジネスの立場の人向け",
      "ベータ試験と同じ85問・170分の模擬試験",
      "4つの分野ごとの練習と、1問ずつ。全問に解説",
    ],
  },
  /*
    2026-11-29 に公開（docs/spec/11-biology.md・12-joho1.md）。高校生（16歳未満を含む）が使うため、
    開発者の決定で「ゲストだけ」で公開している（登録・ログインなし。記録はその端末の中だけ）。
  */
  {
    id: "joho1",
    name: "共通テスト 情報Ⅰ",
    sub: "大学入学共通テスト「情報Ⅰ」",
    url: "https://joho1.study-shiken.com",
    status: "open",
    category: "kyotsu",
    tags: ["登録なし", "60分・100点"],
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
    status: "open",
    category: "kyotsu",
    tags: ["登録なし", "定期テストにも"],
    features: [
      "共通テストの形の模擬試験と、章ごとの練習",
      "グラフ・実験・図の読み取りの問題に、くわしい解説",
      "用語を覚えるカードと4択のクイズ",
    ],
  },
];

/**
 * 分野ごとに試験をまとめる（トップの並び）。試験が1つもない分野は入れない。
 *
 * @param exams 試験の一覧（ふつうは EXAMS。テストでは別の配列を渡せる）
 * @param categories 分野の一覧（ふつうは EXAM_CATEGORIES）
 * @returns 分野と、その分野の試験（EXAMS の並びの順）の組の配列
 */
export function groupExamsByCategory(
  exams: ExamEntry[] = EXAMS,
  categories: ExamCategory[] = EXAM_CATEGORIES,
): { category: ExamCategory; exams: ExamEntry[] }[] {
  return categories
    .map((category) => ({ category, exams: exams.filter((e) => e.category === category.id) }))
    .filter((g) => g.exams.length > 0);
}

/**
 * カードのリンク先を決める。公開中の試験だけ URL を返し、準備中なら null（リンクを出さない）。
 *
 * @param exam 試験の情報
 * @returns リンク先の URL。準備中なら null
 */
export function examHref(exam: ExamEntry): string | null {
  return exam.status === "open" ? exam.url : null;
}

/**
 * 状態の印の文字（色だけで伝えないよう、文字でも出す）。
 *
 * @param status 公開の状態
 * @returns 印の文字
 */
export function statusLabel(status: ExamStatus): string {
  return status === "open" ? "公開中" : "準備中";
}
