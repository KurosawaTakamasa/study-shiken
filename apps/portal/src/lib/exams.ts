/*
  ================================================================
  入口で選べる試験の一覧（トップの「試験を選ぶ」カードのデータ）
  ================================================================
  2026-12-06（G-2。docs/spec/17-growth.md 5-2）から、試験と分野の中身は共通のパッケージ
  packages/roadmap（@study-shiken/roadmap の nodes.ts）に置いています。
  このファイルは、そこから読んで、入口の画面が今まで使ってきた形（EXAMS・EXAM_CATEGORIES）に直すだけです。
  使う側（page.tsx・about・mypage・og-image・brand など）は、今までどおりここから読めば、何も変えずに済みます。

  ■ なぜ roadmap に移したか
    試験をまたいだ「次のステップ」（CLF の次は SAA など）を、入口だけでなく各試験のアプリでも出すためです（G-4）。
    試験の一覧が1か所にあれば、試験を足すときに直すのもそこだけになります。

  ■ 試験を足すとき
    packages/roadmap/src/nodes.ts の NODES に1件足します（公開中なら status: "live"）。
    トップのカード・sitemap・about の一覧は、ここを通って自動で変わります。
    予定の試験（status: "planned"）は、ここで外すので画面には出ません（公開の時期を約束しないため）。
    新しい分野を足すときは、nodes.ts の CATEGORIES に足し、下の CATEGORY_ACCENTS に色も足します。

  ■ 分野の色だけは、このファイルに残す
    色のクラス（border-t-navy など）は Tailwind CSS が「このアプリのファイルの中の文字」から見つけて CSS を作ります。
    roadmap のパッケージに書くと、入口の CSS の設定（globals.css の @source）が packages/roadmap を見ていないので、
    CSS が作られず色が消えます。そのため、見た目の値は入口の中に置きます。
    "border-t-" + 色 のように組み立てず、クラスの名前をそのまま書くのも同じ理由です（組み立てた文字は Tailwind が見つけられない）。
*/
import { CATEGORIES, liveNodes, type CategoryId, type LiveExamNode } from "@study-shiken/roadmap/nodes";

/** 試験の公開の状態（入口の画面での言い方。roadmap の "live" が "open" にあたる） */
export type ExamStatus = "open" | "preparing";

/**
 * 分野（カテゴリー）。トップでは、分野ごとに見出しを立てて試験のカードをまとめる。
 */
export type ExamCategory = {
  /** 分野の短い名前（ページの中の移動先 #cat-<id> に使う） */
  id: string;
  /** 分野の見出し（例：IT の資格試験） */
  title: string;
  /** 上に貼りつく分野の札に出す、短い名前（例：IT 国家試験）。スマホの細い画面でも札が並ぶように、6文字くらいまで */
  short: string;
  /** 「試験を選ぶ」の一覧（ExamPicker.tsx）で、分野の名前の横に出す目的の言い方（例：IT の国家試験に合格したい） */
  goal: string;
  /** だれ向けか・使い方の違い（登録の要る・要らない）を1〜2文で */
  lead: string;
  /** 分野の色（カードの上の線・見出しの左の線・印の枠と文字）。色だけで分けず、見出しの文字でも分ける */
  accent: { cardTop: string; headLeft: string; chip: string };
  /**
   * おすすめの順番（任意）。見出しの下に「A → B → C」の形で出す。
   * steps は試験の id（EXAMS の id）と、試験の名前を短くした文字。note はその順をすすめる理由の1文。
   */
  path?: { steps: { examId: string; label: string }[]; note: string };
};

/**
 * 分野ごとの色（Tailwind のクラスの名前。上の説明のとおり、このファイルに文字のまま書く）。
 * Record<CategoryId, …> にしているので、roadmap に分野を足して色を書き忘れると、型チェックで見つかる。
 */
const CATEGORY_ACCENTS: Record<CategoryId, ExamCategory["accent"]> = {
  ipa: { cardTop: "border-t-navy", headLeft: "border-l-navy", chip: "border-navy text-navy" },
  "cloud-ai": { cardTop: "border-t-cat-cloud", headLeft: "border-l-cat-cloud", chip: "border-cat-cloud text-cat-cloud" },
  business: { cardTop: "border-t-cat-biz", headLeft: "border-l-cat-biz", chip: "border-cat-biz text-cat-biz" },
  kyotsu: { cardTop: "border-t-ok", headLeft: "border-l-ok", chip: "border-ok text-ok" },
  // 2026-12-15（Python 3 実践試験の PY-1）。公開中の試験がまだないので画面には出ない。色は仮で、公開の前（PY-4）に決める
  programming: { cardTop: "border-t-navy", headLeft: "border-l-navy", chip: "border-navy text-navy" },
};

/**
 * 分野の札（トップの、上に貼りつく札の列。2026-12-06 G-3）に出す短い名前。
 * 見出しの名前（「情報処理技術者試験（国家試験）」など）は、札にすると長すぎて、スマホで1枚が画面の半分を占めるため、
 * 札だけ短い名前にする。色と同じく画面の言い方なので、roadmap ではなく入口に置く（分野を足して書き忘れると型チェックで見つかる）。
 */
const CATEGORY_SHORT: Record<CategoryId, string> = {
  ipa: "IT 国家試験",
  // 2026-12-13：「AWS」から変えた。この分野に G検定（AWS ではない）が入ったため
  "cloud-ai": "クラウド・AI",
  business: "ビジネス",
  kyotsu: "共通テスト",
  programming: "プログラミング",
};

/**
 * 分野（トップに出す順）。roadmap の CATEGORIES に、色と札の短い名前を足したもの。
 * 試験がまだない分野は、トップに出ません（groupExamsByCategory が外す）。
 */
export const EXAM_CATEGORIES: ExamCategory[] = CATEGORIES.map((c) => ({
  id: c.id,
  title: c.title,
  short: CATEGORY_SHORT[c.id],
  goal: c.goal,
  lead: c.lead,
  accent: CATEGORY_ACCENTS[c.id],
  // path がない分野では、項目そのものを作らない（今までのデータと同じ形にするため）
  ...(c.path ? { path: { steps: c.path.steps.map((s) => ({ ...s })), note: c.path.note } } : {}),
}));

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
  /** 使い方の目安の短い印（2つまで。例：「登録なしで一部解ける」）。カードの上に小さく出す（roadmap の badges） */
  tags: string[];
  /** アプリの URL（公開前でも、公開したときの URL を書いておく） */
  url: string;
  /** 公開の状態 */
  status: ExamStatus;
  /** できることの短い説明（箇条書き。カードをそろえるため3つにする） */
  features: string[];
  /**
   * 「対応」の札の文（任意。2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）。
   * カードには札の文だけを出し、注・確認日・出典は各試験のサイトのトップに出す（カードを短く保つため）。
   */
  coverageLabel?: string;
};

/**
 * roadmap の公開中の試験1つを、入口のカードの形に直す。
 * roadmap の tags（話題のタグ）とは別に、カードの印は badges にあるので、それを tags に入れる。
 *
 * @param node 公開中の試験
 * @returns 入口のカード1枚分の情報
 */
function toEntry(node: LiveExamNode): ExamEntry {
  return {
    id: node.id,
    name: node.name,
    sub: node.sub,
    url: node.url,
    status: "open",
    category: node.category,
    tags: [...node.badges],
    features: [...node.features],
    // 札のない試験（共通テスト）では、項目そのものを作らない
    ...(node.coverage ? { coverageLabel: node.coverage.label } : {}),
  };
}

/** 選べる試験（並びの順にカードを出す。並びは roadmap の NODES の順。予定の試験は入れない） */
export const EXAMS: ExamEntry[] = liveNodes().map(toEntry);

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
  if (exam.status !== "open") return null;
  return exam.id === "sme" ? "/sme" : exam.url;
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
