/*
  ================================================================
  入口（study-shiken.com）のマイページに返すデータの形（2026-11-29。docs/spec/10-multi-exam.md 9-11）
  ================================================================
  Lambda getPortalOverview（apps/fe/amplify/functions/portal-get-overview）が作り、入口のアプリ（apps/portal）の /mypage が表示します。
  2つのアプリで同じ形を使うため、型をここ1か所に書きます（入口のアプリは、相対パスでこのファイルを読みます）。

  ■ 決まり
    - 本人の分だけ（ログインした人の sub で読む）。
    - 勉強していない試験（模擬試験・練習・1問ずつのどれも解いていない試験）は exams に入れない（開発者の決定）。
    - 連続学習日数は試験をまたいで1つ（2026-11-28 の決定）。
*/

import type { ExamDateEntry } from "./exam-dates";
import type { InProgressItem } from "./in-progress";
import type { PortalHomeLayout } from "./portal-home";

/** 試験の ID（入口の apps/portal/src/lib/exams.ts の id と同じ） */
export type PortalExamId = "fe" | "aif" | "clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva"; // clf・saa・aib は AWS 認定（AWS-7。aib は 2026-12-03 に足した）。sc は情報処理安全確保支援士 科目A-2（2026-12-05）
// gk は G検定（2026-12-13 の GK-4）。入口の試験の一覧（packages/roadmap の nodes.ts）では id が "g-kentei" なので、gk だけは exams.ts の id と違う。
// 公開の前（g-kentei が planned）の間は、入口に G検定のカードがないので、examEntry("gk") は undefined になり、入口の画面には出ない
// pyj は Python 3 実践試験（2026-12-15 の PY-4）。道の id も "pyj"。公開（PY-6）までは道の pyj が planned なので、
// 入口にカードがなく、examEntry("pyj") は undefined になり、入口の画面には出ない（記録は残る）
// dva は AWS 認定 デベロッパー アソシエイト（2026-12-21。docs/spec/25-aws-dva.md）。道の id も "dva"。問題がそろって公開するまでは
// 道の dva が planned なので、pyj のはじめと同じく、入口の画面には出ない（記録は残る）

/** 試験1つ分の状況 */
export type PortalExamOverview = {
  exam: PortalExamId;
  /** 解いた問題の数（模擬試験・練習・1問ずつの合計。同じ問題を何回解いても、解いた回数だけ数える） */
  answeredCount: number;
  /** 受験の回数（模擬試験と練習。1問ずつは含まない） */
  attemptCount: number;
  /** 最後に解いた日時（ISO 形式）。なければ null */
  lastStudiedAt: string | null;
  /**
   * 最近の正答率：新しいほうから最大50問の答えの正答率（0〜100 の整数）。模擬試験・練習・1問ずつのどれも数える。
   * 1問も解いていなければ null。2026-12-14 から（前は「最近5回の受験の平均」で、1問ずつだけの人は null だった）
   */
  recentRate: number | null;
  /**
   * 合格の目安までの距離。模擬試験をまだ受けていなければ null（練習だけ解いた人も null）。
   *   基本情報 … unit "点"：value＝模擬試験の得点（1000点満点）、target＝600
   *   AWS AI  … unit "%"：value＝模擬試験の正答率、target＝70（このサイトの目安）
   *   CLF・SAA … unit "%"：AWS AI と同じ。target＝CLF 70・SAA 72・AIB 70（このサイトの目安。packages/cert-core の試験の設定）
   *   SC      … unit "%"：target＝60
   *
   * ■ 2026-12-06 に足した項目（docs/spec/20-glossary-badge-gauge.md の H-1・H-4）。どれも「省ける」（? 付き）項目です。
   *   前の版の API（Amplify の Lambda）はこれらを返さないので、画面は「ない」ときも動くように作ります。
   *   basis           … value の出し方。"recent-mocks" ＝ 最近の模擬試験（新しいほうから最大3回）の平均。
   *                     ないときは、前の版の「いちばん新しい模擬試験1回」の値。
   *   mockCount       … 平均に使った模擬試験の回数（1〜3）。1回だけなら、画面は「参考（1回分）」と出す
   *   min・max        … 平均に使った回の、いちばん低い値と高い値（幅。value と同じ単位）
   *   scaledPassScore … 本番の合格スコア（100〜1,000 の換算スコア。AWS 認定だけ。AWS AI・CLF 700、SAA 720、AIB 700）。
   *                     画面の注記「本番の合格点は 1,000点中◯点」に使う（試験ごとに違うので、試験の設定から渡す）
   */
  pass: {
    unit: "点" | "%";
    value: number;
    target: number;
    basis?: "recent-mocks";
    mockCount?: number;
    min?: number;
    max?: number;
    scaledPassScore?: number;
  } | null;
  /** いちばん正答率の低い分野（基本情報は細かい分野、AWS AI は5つの分野）。記録が少なくて決められなければ null */
  weak: { label: string; rate: number } | null;
  /** 次にやることのリンク（最大3つ。href は、その試験のサイトの絶対 URL） */
  next: { label: string; href: string }[];
};

/** getPortalOverview の返り値 */
export type PortalOverview = {
  sme?: { tried: number; correct: number; total: number };
  /** 連続学習日数（試験をまたいで1つ）。記録がなければ null */
  streak: { current: number; longest: number; studiedToday: boolean } | null;
  /** 勉強している試験だけ（並びは exams.ts と同じ：基本情報 → AWS AI → クラウドプラクティショナー → ソリューションアーキテクト アソシエイト） */
  exams: PortalExamOverview[];
  /**
   * 解いている途中の回（全部の試験をまとめて、最後に触った日時の新しい順。href は各試験のサイトの絶対 URL）。2026-12-06 に足した。
   * 選んだ答えの中身・正解・解説は入れず、答えた数と全部の数だけ（shared/in-progress.ts）。
   * 前の Lambda（apps/fe/amplify）は返さないので、ない（undefined）ときは「途中の回はない」とみなす。
   */
  inProgress?: InProgressItem[];
  /**
   * 入口のホームの「いま取り組んでいる試験」の並べ方（本人が選んだもの。shared/portal-home.ts）。2026-12-14 に足した。
   * まだ選んでいなければ null。前の API は返さないので、ない（undefined）ときも「選んでいない」とみなす。
   */
  homeLayout?: PortalHomeLayout | null;
  /**
   * 試験ごとの受験日（近い順。今日より前の日も含む。shared/exam-dates.ts）。2026-12-14 に足した。
   * 前の API は返さないので、ない（undefined）ときは「1つも入れていない」とみなす。
   */
  examDates?: ExamDateEntry[];
};
