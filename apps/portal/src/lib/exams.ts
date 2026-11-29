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
    features: [
      "本番と同じ60分・100点の形の模擬試験と、論点ごとの短い練習",
      "大問・空欄の形（マークの解答欄）で、提出するとすぐに採点と解説",
      "用語を覚えるカードと4択のクイズ",
      "登録なしで、すべての問題を解ける（記録はその端末の中だけ）",
      "すべて無料",
    ],
  },
  {
    id: "bio",
    name: "高校生物（生物基礎）",
    sub: "大学入学共通テスト「生物基礎」・定期テスト",
    url: "https://bio.study-shiken.com",
    status: "open",
    features: [
      "共通テストの形の模擬試験と、章ごとの練習",
      "グラフ・実験・図の読み取りの問題に、くわしい解説",
      "用語を覚えるカードと4択のクイズ",
      "登録なしで、すべての問題を解ける（記録はその端末の中だけ）",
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
