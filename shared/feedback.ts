/*
  ================================================================
  誤り報告と評価（M10）：入力の確認・回数の制限・集計・通知メール
  ================================================================
  docs/spec/03-features.md 5章。有料会員が、解説を読んだあとに
    - 「誤りを報告」（種類＋コメント）
    - 「評価」（星1〜5。1人1問1件で、2回目は上書き）
  を送れます。報告が届いたら、管理者にメールで知らせます。

  このファイルは DB やメールの送信には触れない「純粋な関数」だけを置いています。
  Lambda（createReport・rateQuestion）と画面（報告のフォーム・管理画面）の両方から使い、
  feedback.test.ts で単体テストしています。

  ■ 画面でも確かめるのに、サーバーでも確かめる理由
    画面の確認（文字数の表示など）は、使う人に早く知らせるためのものです。
    画面は開発者ツールで書き換えられるので、本当の確認は必ず Lambda で、同じ関数を使って行います。
*/

import { jstDate } from "./date";

// ---------------------------------------------------------------
// 報告の種類とコメント
// ---------------------------------------------------------------

/**
 * 報告の種類。
 * 仕様書では wrong-answer のように「-」で書いていましたが、GraphQL（AppSync の API の形式）の
 * enum（決まった値の一覧）には「-」が使えないので、「_」でつないでいます。
 */
export const REPORT_CATEGORIES = ["wrong_answer", "unclear", "typo", "other"] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

/** 画面に出す、報告の種類の名前 */
export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  wrong_answer: "正解が違う",
  unclear: "解説がわかりにくい",
  typo: "誤字・脱字",
  other: "その他",
};

/** 報告の状態（管理画面で変える） */
export const REPORT_STATUSES = ["open", "in_progress", "done"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** 画面に出す、報告の状態の名前 */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "未対応",
  in_progress: "対応中",
  done: "対応済み",
};

/** コメントの最大の文字数 */
export const REPORT_COMMENT_MAX = 500;

/** 確かめたあとの報告の中身 */
export type ReportInput = { category: ReportCategory; comment: string };

/**
 * 文字数を数える。
 * JavaScript の length は、絵文字などを2文字と数えることがあるので、
 * [...text]（1文字ずつに分ける書き方）の数で数えます。画面の「あと何文字」と数え方をそろえるためです。
 */
export function countChars(text: string): number {
  return [...text].length;
}

/**
 * 報告の中身を確かめて、整えた値を返す。
 *
 *   - 種類は REPORT_CATEGORIES のどれか
 *   - コメントは前後の空白を取り除き、500文字まで
 *   - 種類が「その他」のときは、コメントが必要（何のことか分からないため）
 *
 * @param category 種類（画面から届いた値）
 * @param comment コメント（画面から届いた値。省略できる）
 * @returns 整えた報告
 * @throws 正しくなければ、画面にそのまま出せる文のエラー
 */
export function validateReport(category: unknown, comment: unknown): ReportInput {
  if (typeof category !== "string" || !(REPORT_CATEGORIES as readonly string[]).includes(category)) {
    throw new Error("報告の種類を選んでください");
  }
  if (comment !== undefined && comment !== null && typeof comment !== "string") {
    throw new Error("コメントの形が正しくありません");
  }
  const text = (comment ?? "").trim();
  if (countChars(text) > REPORT_COMMENT_MAX) {
    throw new Error(`コメントは${REPORT_COMMENT_MAX}文字までです`);
  }
  if (category === "other" && text === "") {
    throw new Error("「その他」を選んだときは、コメントを書いてください");
  }
  return { category: category as ReportCategory, comment: text };
}

/**
 * 評価（星の数）を確かめる。
 *
 * @param score 画面から届いた値
 * @returns 1〜5 の整数
 * @throws 1〜5 の整数でなければエラー
 */
export function validateScore(score: unknown): number {
  if (typeof score !== "number" || !Number.isInteger(score) || score < 1 || score > 5) {
    throw new Error("評価は星1〜5で選んでください");
  }
  return score;
}

/**
 * 評価（Rating）の id を作る。"<sub>#<問題ID>" の形。
 * 1人1問1件にするため、だれの・どの問題の評価かだけで id が決まるようにしています。
 * 同じ id で書けば、前の評価が上書きされます。
 */
export function ratingId(sub: string, questionId: string): string {
  return `${sub}#${questionId}`;
}

// ---------------------------------------------------------------
// 連続投稿の制限（1分に1件、1日10件まで）
// ---------------------------------------------------------------

/** 前の報告から、次の報告まで空ける秒数 */
export const REPORT_INTERVAL_SEC = 60;
/** 1日（日本の日付）に送れる報告の数 */
export const REPORT_DAILY_LIMIT = 10;

/**
 * 回数の制限のために、利用者ごとに覚えておく値（UserStats に入れる）。
 * まだ一度も報告していなければ、どれも空です。
 */
export type ReportLimitState = {
  lastReportAt?: string | null; //  最後に報告した時刻（ISO 8601）
  reportDay?: string | null; //     reportCount を数えている日（日本の日付 "YYYY-MM-DD"）
  reportCount?: number | null; //   その日に送った数
};

/** 制限の判定の結果 */
export type ReportLimitDecision =
  | { ok: true; next: { lastReportAt: string; reportDay: string; reportCount: number } }
  | { ok: false; message: string };

/**
 * 今、報告を受け付けてよいかを決める。受け付けるなら、次に覚えておく値も返す。
 *
 * 「1日」は日本の日付で数えます（夜0時に数が0に戻る）。日付が変わっていれば、数え直します。
 *
 * @param state 今覚えている値
 * @param now 今の時刻（サーバーの時計）
 * @returns 受け付けてよいか。よければ次の値、だめなら画面に出す文
 */
export function decideReportLimit(state: ReportLimitState | null | undefined, now: Date): ReportLimitDecision {
  const today = jstDate(now);
  const last = state?.lastReportAt ? Date.parse(state.lastReportAt) : NaN;

  // 前の報告から60秒たっていなければ断る（時計の進み方の差で last が未来でも、同じく断る）
  if (!Number.isNaN(last) && now.getTime() - last < REPORT_INTERVAL_SEC * 1000) {
    return { ok: false, message: "続けて報告するときは、1分ほど時間をおいてください" };
  }

  const countToday = state?.reportDay === today ? (state.reportCount ?? 0) : 0;
  if (countToday >= REPORT_DAILY_LIMIT) {
    return { ok: false, message: `報告は1日${REPORT_DAILY_LIMIT}件までです。明日またお願いします` };
  }

  return {
    ok: true,
    next: { lastReportAt: now.toISOString(), reportDay: today, reportCount: countToday + 1 },
  };
}

// ---------------------------------------------------------------
// 管理画面：絞り込みと、問題ごとの平均評価
// ---------------------------------------------------------------

/** 管理画面で扱う報告（Report のうち、使う項目） */
export type ReportRow = {
  id: string;
  questionId: string;
  category: ReportCategory;
  comment: string;
  status: ReportStatus;
  createdAt: string;
};

/** 絞り込みの条件。"all"（または空の文字）なら、その条件では絞らない */
export type ReportFilter = {
  status: ReportStatus | "all";
  category: ReportCategory | "all";
  questionId: string;
};

/**
 * 報告を条件で絞り込み、新しい順に並べる。
 * 問題IDは、前後の空白を除いて「含んでいれば」残す（alg- のように途中まででも探せるように）。
 *
 * @param rows すべての報告
 * @param filter 絞り込みの条件
 */
export function filterReports(rows: readonly ReportRow[], filter: ReportFilter): ReportRow[] {
  const q = filter.questionId.trim();
  return rows
    .filter((r) => filter.status === "all" || r.status === filter.status)
    .filter((r) => filter.category === "all" || r.category === filter.category)
    .filter((r) => q === "" || r.questionId.includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** 問題ごとの評価のまとめ */
export type RatingSummary = { questionId: string; count: number; average: number };

/**
 * 評価を問題ごとにまとめ、件数と平均（小数第1位まで）を出す。
 * 並びは平均の低い順（直したほうがよさそうな問題を上に）。平均が同じなら件数の多い順、さらに問題IDの順。
 *
 * @param ratings すべての評価（問題IDと星の数）
 */
export function summarizeRatings(ratings: readonly { questionId: string; score: number }[]): RatingSummary[] {
  const sums = new Map<string, { total: number; count: number }>();
  for (const r of ratings) {
    const s = sums.get(r.questionId) ?? { total: 0, count: 0 };
    s.total += r.score;
    s.count += 1;
    sums.set(r.questionId, s);
  }
  return [...sums.entries()]
    .map(([questionId, s]) => ({ questionId, count: s.count, average: Math.round((s.total / s.count) * 10) / 10 }))
    .sort((a, b) => a.average - b.average || b.count - a.count || a.questionId.localeCompare(b.questionId));
}

// ---------------------------------------------------------------
// 管理者への通知メール
// ---------------------------------------------------------------

/** メールに載せるコメントの冒頭の文字数 */
export const MAIL_COMMENT_HEAD = 100;

/**
 * 報告が届いたことを知らせるメールの件名と本文を作る。
 *
 * ■ 本文をテキスト（HTML でない）にする理由
 *   コメントは利用者が書いた文なので、HTML のメールに入れると、タグを書き込まれて
 *   見た目を変えられたり、偽のリンクを入れられたりするおそれがあります。テキストのメールなら、書いたとおりに出るだけです。
 * ■ 利用者のメールアドレスを載せない理由
 *   管理に必要なのは「どの問題の、どんな報告か」だけなので、個人の情報は載せません。
 *
 * @param report 報告の id・問題ID・種類・コメント
 * @param adminUrl 管理画面の URL
 */
export function reportMail(
  report: { id: string; questionId: string; category: ReportCategory; comment: string },
  adminUrl: string,
): { subject: string; body: string } {
  const chars = [...report.comment];
  const head = chars.length > MAIL_COMMENT_HEAD ? `${chars.slice(0, MAIL_COMMENT_HEAD).join("")}…` : report.comment;
  return {
    subject: `[誤り報告] ${report.questionId}（${REPORT_CATEGORY_LABELS[report.category]}）`,
    body: [
      "問題の誤り報告が届きました。",
      "",
      `問題ID：${report.questionId}`,
      `種類：${REPORT_CATEGORY_LABELS[report.category]}`,
      `コメント（冒頭）：${head === "" ? "（なし）" : head}`,
      `報告ID：${report.id}`,
      "",
      `管理画面：${adminUrl}`,
    ].join("\n"),
  };
}
