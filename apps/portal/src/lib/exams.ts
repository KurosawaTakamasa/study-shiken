/*
  ================================================================
  入口で選べる試験の一覧（トップの「試験を選ぶ」カードのデータ）
  ================================================================
  試験を足すときは、下の配列 EXAMS に1件足すだけで、トップのカードと sitemap に反映されます。

  ■ 公開中と準備中
    status が "open" の試験だけ、カードからアプリへリンクします。
    "preparing"（準備中）の試験は、リンクを出さずに「準備中」の印を出します。
    AWS AI プラクティショナーは、2026-11-29 に公開中にしました（開発者の決定。docs/spec/10-multi-exam.md の MX-9）。
*/

/** 試験の公開の状態 */
export type ExamStatus = "open" | "preparing";

/** 入口のカード1枚分の試験の情報 */
export type ExamEntry = {
  /** 試験の短い名前（URL のサブドメインと同じ。"fe"・"aif"） */
  id: string;
  /** 試験の名前（カードの見出し） */
  name: string;
  /** 試験の名前の補足（実施団体・試験の区分など） */
  sub: string;
  /** アプリの URL（公開前でも、公開したときの URL を書いておく） */
  url: string;
  /** 公開の状態 */
  status: ExamStatus;
  /** できることの短い説明（箇条書き） */
  features: string[];
};

/** 選べる試験（並びの順にカードを出す） */
export const EXAMS: ExamEntry[] = [
  {
    id: "fe",
    name: "基本情報技術者試験 科目B",
    sub: "IPA（情報処理推進機構）の国家試験",
    url: "https://fe.study-shiken.com",
    status: "open",
    features: [
      "本番の CBT に近い画面の模擬試験（20問・100分）と、5問の練習",
      "分野と難易度を選んで1問ずつ解ける",
      "擬似言語をブラウザで動かして、トレース表を確かめられる",
      "試験の形式や勉強のしかたの解説記事",
      "すべて無料",
    ],
  },
  {
    id: "aif",
    name: "AWS 認定 AI プラクティショナー",
    sub: "AWS 認定（AIF-C01）",
    url: "https://aif.study-shiken.com",
    status: "open",
    features: [
      "本番と同じ65問・90分の模擬試験（第1回は登録なしで解ける）",
      "5つの分野ごとの練習と、1問ずつ解けるモード",
      "全問に解説。マイページで分野別の正答率や苦手な分野が分かる",
      "基本情報と同じアカウントで使える",
      "すべて無料",
    ],
  },
];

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
