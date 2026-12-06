/*
  ================================================================
  入口のマイページの表示用の文を作る関数（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  API の操作 getPortalOverview が返す数（PortalOverview）を、画面に出す文に直します。
  画面の部品（src/components/mypage/OverviewView.tsx）から分けて「純粋な関数」（同じ値を渡せば、いつも同じ答えを返す関数）
  にしているのは、単体テスト（mypage-format.test.ts）で、文の作り方を確かめやすくするためです。

  ■ 合格の目安までの距離（開発者の決定 2026-11-29）
    基本情報 … 最近の模擬試験の得点（1問50点・1000点満点）と、合格ライン 600点の差。「あと○点」。
    AWS AI  … 最近の模擬試験の正答率と、このサイトの目安 70% の差。「あと○%」。
               本番の 700/1000 はスケールスコア（問題の難しさなどで点を調整した点数）で、計算方法が公開されていないため、
               正答率での「このサイトの目安」として示し、そのことを注記します。
    情報処理安全確保支援士（SC。2026-12-05）… 最近の模擬試験の正答率と、このサイトの目安 60% の差。
               本番の科目A-2 は100点満点で60点が基準点なので、AWS の「スケールスコア」の注記ではなく、SC の注記を出します。
    目安を上回っていれば「目安を超えています」、ちょうど同じなら「目安に届いています」。

  ■ 2026-12-05 のマイページの組み直し（開発者の依頼「長くて見にくいので、デザインを再構成して」）で足した関数
    試験が増えても1画面に複数の試験が見えるよう、試験ごとの大きなカードを「1〜2行の行」の一覧にしました。
    そのための並べ替え（最近解いた順）・短い日付（「今日」「3日前」）・合格の目安までの進み（バーの長さ）・
    まだ解いていない試験の一覧を、ここで作ります（画面の部品は src/components/mypage/OverviewView.tsx）。
*/

import type { PortalExamId, PortalExamOverview } from "../../../fe/shared/portal-overview";

import { EXAMS, type ExamEntry } from "./exams";

/** 合格の目安の、画面に出す文 */
export type PassView = {
  /** 今の値の名前（例：「最近の模擬試験の得点」） */
  valueLabel: string;
  /** 今の値（例：「540点」） */
  valueText: string;
  /** 目安の名前と値（例：「合格ライン 600点」） */
  targetText: string;
  /** 距離（例：「あと60点」「目安を超えています」） */
  distanceText: string;
  /** 目安に届いているか（届いていれば、色と記号を変える） */
  reached: boolean;
  /** 注記（AWS AI だけ。なければ null） */
  note: string | null;
};

/** 情報処理安全確保支援士（SC）の目安についての注記（docs/research/sc/official-facts.md 2章の合格基準） */
export const SC_PASS_NOTE = "本番の科目A-2 は100点満点で60点以上が基準点です。このサイトでは、正答率 60% を目安にしています。";

/** AWS AI の目安についての注記（開発者の決定どおりの文） */
export const AIF_PASS_NOTE =
  "本番の 700/1000 はスケールスコアで、計算方法が公開されていないため、このサイトでは正答率の目安で示しています。";

/**
 * 合格の目安までの距離を、画面に出す文にする。
 *
 * @param exam 試験の ID
 * @param pass API が返した値（模擬試験をまだ受けていなければ null）
 * @returns 画面に出す文。模擬試験をまだ受けていなければ null
 */
export function passView(exam: PortalExamId, pass: PortalExamOverview["pass"]): PassView | null {
  if (!pass) return null;
  const isFe = exam === "fe";
  const diff = pass.target - pass.value;
  return {
    valueLabel: isFe ? "最近の模擬試験の得点" : "最近の模擬試験の正答率",
    valueText: `${pass.value}${pass.unit}`,
    targetText: isFe ? `合格ライン ${pass.target}${pass.unit}` : `このサイトの目安 ${pass.target}${pass.unit}`,
    distanceText: diff > 0 ? `あと${diff}${pass.unit}` : diff === 0 ? "目安に届いています" : "目安を超えています",
    reached: diff <= 0,
    note: isFe ? null : exam === "sc" ? SC_PASS_NOTE : AIF_PASS_NOTE,
  };
}

/**
 * ISO 形式の日時を、日本の日付「2026年11月29日」にする。
 * サーバーの時刻は UTC（イギリスの時刻）で記録しているので、日本の時刻（Asia/Tokyo）に直してから日付にします。
 * そうしないと、夜9時より前（日本の朝9時前）に解いた日が、前の日に見えてしまうためです。
 *
 * @param iso ISO 形式の日時（なければ null）
 * @returns 日付の文。null なら「まだありません」
 */
export function formatStudyDate(iso: string | null): string {
  if (!iso) return "まだありません";
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric" });
}

/**
 * 試験の ID から、入口の試験の一覧（exams.ts）の情報を探す。
 *
 * @param exam 試験の ID
 * @returns 試験の情報。一覧にない ID なら undefined（新しい試験を API だけ先に足したときなど）
 */
export function examEntry(exam: PortalExamId): ExamEntry | undefined {
  return EXAMS.find((e) => e.id === exam);
}

/** 試験の短い名前（「解いている途中」のカードに小さく添える。長い正式名だと、カードの中で何行にもなるため） */
const SHORT_LABELS: Record<PortalExamId, string> = {
  fe: "基本情報",
  sc: "支援士",
  aif: "AWS AI",
  clf: "CLF",
  saa: "SAA",
  aib: "AIB",
};

/**
 * 試験の短い名前（例："基本情報"・"CLF"）。
 *
 * @param exam 試験の ID
 */
export function examShortLabel(exam: PortalExamId): string {
  return SHORT_LABELS[exam];
}

/**
 * その試験のサイトの、マイページの URL。
 *
 * @param entry 試験の情報
 * @returns マイページの絶対 URL（例：https://fe.study-shiken.com/mypage）
 */
export function examMyPageUrl(entry: ExamEntry): string {
  return `${entry.url}/mypage`;
}

/*
  ================================================================
  ここから下は 2026-12-05 のマイページの組み直しで足した関数
  ================================================================
*/

/**
 * 記録がアカウントに残る試験（API の getPortalOverview が返しうる試験）。
 * Record<PortalExamId, true> にしているのは、API の型（PortalExamId）に試験が足されたとき、ここに書き忘れると
 * 型チェック（npm run build）がエラーで知らせてくれるようにするためです（配列だと、書き忘れても気づけない）。
 * 共通テスト（情報Ⅰ・生物基礎）は登録なしで使うサイトで、記録はその端末の中だけなので、ここには入りません。
 */
const RECORDED: Record<PortalExamId, true> = { fe: true, sc: true, clf: true, aif: true, saa: true, aib: true };

/**
 * その試験の記録がアカウントに残るか（＝入口のマイページに出せる試験か）。
 *
 * @param id 試験の ID（exams.ts の id）
 * @returns 記録が残る試験なら true
 */
export function isRecordedExam(id: string): id is PortalExamId {
  return Object.hasOwn(RECORDED, id);
}

/**
 * 試験の状況を「最近解いた順」に並べる。最後に解いた日がない試験は、いちばん後ろ。
 * 同じ日時どうしは、もとの並び（exams.ts の順）のまま（Array の sort は、同じ順位のものの並びを変えない＝安定）。
 * 元の配列は変えず、並べた新しい配列を返します（React の画面のデータを、うっかり書き換えないため）。
 *
 * @param exams API が返した試験の状況
 * @returns 最近解いた順に並べた新しい配列
 */
export function sortByRecent(exams: PortalExamOverview[]): PortalExamOverview[] {
  const time = (e: PortalExamOverview) => (e.lastStudiedAt ? new Date(e.lastStudiedAt).getTime() : -Infinity);
  return [...exams].sort((a, b) => time(b) - time(a));
}

/**
 * 日時を、日本の時刻での「年・月・日」の数にする（日の数の差を出すため）。
 *
 * @param d 日時
 * @returns 日本の時刻での、その日の 0 時を UTC の数（ミリ秒）で表したもの
 */
function tokyoDay(d: Date): number {
  // en-CA の形式は「2026-11-29」なので、そのまま年・月・日に分けられる
  const [y, m, day] = d.toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }).split("-").map(Number);
  return Date.UTC(y, m - 1, day);
}

/**
 * 最後に解いた日を、一覧の行に出す短い文にする。
 *   今日 → 「今日」、1日前 → 「きのう」、6日前まで → 「3日前」、それより前 → 「11月28日」（年が違えば「2025年11月28日」）。
 * 一覧では、正確な日付より「どのくらい前か」のほうが、続けているかどうかを一目で分かりやすいためです
 * （正確な日付は、行を開いた中に formatStudyDate で出します）。
 * 日の区切りは日本の時刻（Asia/Tokyo）で数えます（formatStudyDate と同じ理由）。
 *
 * @param iso ISO 形式の日時（なければ null）
 * @param now 今の日時（テストで決まった日を渡せるよう、引数で受け取る）
 * @returns 短い日付の文。null なら「まだありません」
 */
export function formatRecentDay(iso: string | null, now: Date): string {
  if (!iso) return "まだありません";
  const date = new Date(iso);
  const days = Math.round((tokyoDay(now) - tokyoDay(date)) / 86_400_000);
  if (days <= 0) return "今日";
  if (days === 1) return "きのう";
  if (days <= 6) return `${days}日前`;
  const sameYear = date.toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }).slice(0, 4) === now.toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }).slice(0, 4);
  return date.toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    ...(sameYear ? {} : { year: "numeric" }),
    month: "long",
    day: "numeric",
  });
}

/**
 * 合格の目安までの進み（バーの長さ。0〜100 の整数）。目安に届いていれば 100。
 *
 * @param pass API が返した値（模擬試験をまだ受けていなければ null）
 * @returns 進みの割合。模擬試験をまだ受けていなければ null
 */
export function passProgress(pass: PortalExamOverview["pass"]): number | null {
  if (!pass) return null;
  if (pass.target <= 0) return 100; // 目安が 0 以下になることはないはずだが、0 で割らないように
  return Math.max(0, Math.min(100, Math.round((pass.value / pass.target) * 100)));
}

/**
 * まだ解いていない試験（記録が残る試験のうち、公開中で、API の結果に入っていないもの。exams.ts の順）。
 * マイページの下に「ほかの試験も始めてみる」の小さなリンクとして出します。
 *
 * @param studying API が返した、勉強している試験の状況
 * @param exams 試験の一覧（ふつうは EXAMS。テストでは別の配列を渡せる）
 * @returns まだ解いていない試験の情報
 */
export function notStartedExams(studying: PortalExamOverview[], exams: ExamEntry[] = EXAMS): ExamEntry[] {
  const started = new Set<string>(studying.map((e) => e.exam));
  return exams.filter((e) => e.status === "open" && isRecordedExam(e.id) && !started.has(e.id));
}

/**
 * 登録なしで使う試験（記録がアカウントに残らないので、マイページに出ない試験。共通テストなど）。
 * 「どうしてここに出ないのか」を一文で伝えるために使います。
 *
 * @param exams 試験の一覧（ふつうは EXAMS）
 * @returns 公開中で、記録がアカウントに残らない試験の情報
 */
export function guestOnlyExams(exams: ExamEntry[] = EXAMS): ExamEntry[] {
  return exams.filter((e) => e.status === "open" && !isRecordedExam(e.id));
}
