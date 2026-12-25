/*
  ================================================================
  入口のマイページの表示用の文を作る関数（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  API の操作 getPortalOverview が返す数（PortalOverview）を、画面に出す文に直します。
  画面の部品（src/components/mypage/OverviewView.tsx）から分けて「純粋な関数」（同じ値を渡せば、いつも同じ答えを返す関数）
  にしているのは、単体テスト（mypage-format.test.ts）で、文の作り方を確かめやすくするためです。

  ■ 合格の目安までの距離（開発者の決定 2026-11-29。2026-12-06 に見直し：下の「2026-12-06」の節）
    基本情報 … 最近の模擬試験の得点（1問50点・1000点満点）と、合格ライン 600点の差。「あと○点」。
    AWS AI  … 最近の模擬試験の正答率と、このサイトの目安 70% の差。「あと○%」。
               本番の 700/1000 はスケールスコア（問題の難しさなどで点を調整した点数）で、計算方法が公開されていないため、
               正答率での「このサイトの目安」として示し、そのことを注記します。
    情報処理安全確保支援士（SC。2026-12-05）… 最近の模擬試験の正答率と、このサイトの目安 60% の差。
               本番の科目A-2 は100点満点で60点が基準点なので、AWS の「スケールスコア」の注記ではなく、SC の注記を出します。
    目安を上回っていれば「目安を超えています」、ちょうど同じなら「目安に届いています」。

  ■ 2026-12-06 の見直し（docs/spec/20-glossary-badge-gauge.md の H-1・H-4）
    - 誤りを直した：AWS の試験すべてに「本番の 700/1000」と出していたが、SAA の本番の合格スコアは 720。
      値を試験ごとに持ち（cert-core の ExamSpec の scaledPassScore・AWS AI の定数）、API から受け取って注記に入れる。
    - 基本情報の行にも、結果の画面と同じ IRT の注記を出す（それまでは注記がなかった）。
    - 値を「いちばん新しい模擬試験1回」から「最近の模擬試験3回の平均と幅」にした（計算は apps/fe/shared/portal-overview-logic.ts の mockGauge）。
    - どの試験にも「本番の点数に換えたものではありません。」をいつも出す。

  ■ 2026-12-05 のマイページの組み直し（開発者の依頼「長くて見にくいので、デザインを再構成して」）で足した関数
    試験が増えても1画面に複数の試験が見えるよう、試験ごとの大きなカードを「1〜2行の行」の一覧にしました。
    そのための並べ替え（最近解いた順）・短い日付（「今日」「3日前」）・合格の目安までの進み（バーの長さ）・
    まだ解いていない試験の一覧を、ここで作ります（画面の部品は src/components/mypage/OverviewView.tsx）。
*/

import type { PortalExamId, PortalExamOverview } from "../../../fe/shared/portal-overview";

import type { ExamId as RoadmapExamId } from "@study-shiken/roadmap/nodes";
import type { ArtMotif } from "@study-shiken/ui/ExamArt";

import { EXAMS, type ExamEntry } from "./exams";

/** 合格の目安の、画面に出す文 */
export type PassView = {
  /** 見出し（「合格ラインまでの目安（このサイトでの目安）」。2026-12-06 H-4） */
  heading: string;
  /** 今の値の名前（例：「最近の模擬試験3回の平均」「参考（1回分）：最近の模擬試験」） */
  valueLabel: string;
  /** 今の値（例：「64%」「540点」） */
  valueText: string;
  /** 幅（例：「（58〜70%）」）。1回分だけのとき・前の版の API のときは null */
  rangeText: string | null;
  /** 目安の名前と値（例：「このサイトの目安 70%」） */
  targetText: string;
  /** 距離（例：「あと6%」「目安を超えています」） */
  distanceText: string;
  /** 短い1行（入口のホームのカード用。例：「最近3回の平均 64%・あと6%」「64%（参考・1回分）・あと6%」） */
  summaryText: string;
  /** 1回分だけの値か（画面で「参考」と添える。1回の値は回のむずかしさでぶれるため） */
  provisional: boolean;
  /** 目安に届いているか（届いていれば、色と記号を変える） */
  reached: boolean;
  /** 注記（いつも出す。「本番の点数に換えたものではありません。」＋試験ごとの文） */
  note: string;
};

/** ゲージの見出し（計画書 20 の 5章の文。「このサイトでの目安」であることを、見出しでも言う） */
export const PASS_HEADING = "合格ラインまでの目安（このサイトでの目安）";

/** どの試験にも、いつも出す注記の最初の文（計画書 20 の 5章） */
export const PASS_NOT_OFFICIAL = "本番の点数に換えたものではありません。";

/**
 * 基本情報の注記（結果の画面 apps/fe/src/components/result/ResultScreen.tsx と同じ文。2026-12-06 H-1 で足した）。
 * IRT ＝ 項目応答理論。問題ごとの難しさなどから点数を出す方法で、正解の数から本番の点数を計算できない。
 * 出典：IPA の試験要綱 Ver.5.6 の「採点方式・配点・合格基準」（基本情報は IRT による評価点で、科目B は 1,000点満点で600点が基準点）。
 */
export const FE_PASS_NOTE =
  "本番の試験は IRT（項目応答理論。問題ごとの難しさなどをもとに点数を出す方法）で採点されるため、この点数は目安です。";

/** 情報処理安全確保支援士（SC）の目安についての注記（docs/research/sc/official-facts.md 2章の合格基準） */
export const SC_PASS_NOTE = "本番の科目A-2 は100点満点で60点以上が基準点です。このサイトでは、正答率 60% を目安にしています。";

/**
 * G検定の目安についての注記（2026-12-13 の GK-4。docs/spec/21-g-kentei.md 2章）。
 * G検定は、JDLA が合格基準を公開していないので、本番の点数の話はせず、「このサイトの目安」であることだけを書く。
 */
export const GK_PASS_NOTE = "G検定の本番の合格基準は公開されていません。このサイトでは、正答率 70% を目安にしています。";

/**
 * Python 3 実践試験の目安についての注記（2026-12-15 の PY-4。docs/research/python-jissen/official-facts.md）。
 * この試験は、合格ライン（正答率 70%・1000点中 700点）が公式に公開されているので、それと同じ値を目安にしていることを書く。
 * AWS の「換算スコア」の文（awsPassNote）は、この試験には合わないので使わない。
 */
export const PYJ_PASS_NOTE = "本番の合格ラインは正答率 70%（1000点中 700点）と公開されています。このサイトでも、正答率 70% を目安にしています。";

/**
 * AWS 認定（AWS AI・CLF・SAA・AIB）の目安についての注記。
 * 2026-12-06 までは「本番の 700/1000」と全部の AWS の試験で同じ数字を出していたが、SAA の本番の合格スコアは 720 なので、
 * 試験ごとの値（API が返す scaledPassScore。値は試験の設定 ExamSpec と AWS AI の定数に持つ）を入れるようにした（H-1）。
 * 前の版の API（scaledPassScore を返さない）のときは、数字を出さない文にする（まちがった数字を出さないため）。
 *
 * @param scaledPassScore 本番の合格スコア（なければ undefined）
 * @returns 注記の文
 */
export function awsPassNote(scaledPassScore: number | undefined): string {
  const score = scaledPassScore === undefined ? "" : ` 1,000点中 ${scaledPassScore.toLocaleString("ja-JP")}点`;
  return `本番の合格点は${score}の換算スコアで、計算方法が公開されていないため、このサイトでは正答率の目安で示しています。`;
}

/**
 * 試験ごとの注記（いつも「本番の点数に換えたものではありません。」から始める）。
 *
 * @param exam 試験の ID
 * @param pass API が返した値
 * @returns 注記の文
 */
function passNote(exam: PortalExamId, pass: NonNullable<PortalExamOverview["pass"]>): string {
  // G検定（gk）・Python 3 実践試験（pyj）は AWS の「換算スコア」の文にしない（GK_PASS_NOTE・PYJ_PASS_NOTE）
  const specific =
    exam === "fe"
      ? FE_PASS_NOTE
      : exam === "sc"
        ? SC_PASS_NOTE
        : exam === "gk"
          ? GK_PASS_NOTE
          : exam === "pyj"
            ? PYJ_PASS_NOTE
            : awsPassNote(pass.scaledPassScore);
  return `${PASS_NOT_OFFICIAL}${specific}`;
}

/**
 * 合格の目安までの距離を、画面に出す文にする。
 *
 * ■ 2026-12-06 の見直し（docs/spec/20-glossary-badge-gauge.md の H-1・H-4・5章）
 *   値は「最近の模擬試験（最大3回）の平均」。2回以上なら幅も出し、1回だけなら「参考（1回分）」と添える。
 *   前の版の API（basis などを返さない＝いちばん新しい1回の値）も、1回分として扱う。
 *   「合格率」「合格できます」「推定◯点」のような、本番の結果を言い当てるような言い方はしない。
 *   このサイトの問題の正答率と、本番の点数の関係は分からないため（本番は IRT や換算スコアで、計算方法も公開されていない）。
 *
 * @param exam 試験の ID
 * @param pass API が返した値（模擬試験をまだ受けていなければ null）
 * @returns 画面に出す文。模擬試験をまだ受けていなければ null
 */
export function passView(exam: PortalExamId, pass: PortalExamOverview["pass"]): PassView | null {
  if (!pass) return null;
  const count = pass.basis === "recent-mocks" && pass.mockCount ? pass.mockCount : 1;
  const provisional = count <= 1;
  const u = pass.unit;
  const diff = pass.target - pass.value;
  const distanceText = diff > 0 ? `あと${diff}${u}` : diff === 0 ? "目安に届いています" : "目安を超えています";
  const hasRange = !provisional && pass.min !== undefined && pass.max !== undefined;
  return {
    heading: PASS_HEADING,
    valueLabel: provisional ? "参考（1回分）：最近の模擬試験" : `最近の模擬試験${count}回の平均`,
    valueText: `${pass.value}${u}`,
    rangeText: hasRange ? `（${pass.min}〜${pass.max}${u}）` : null,
    targetText: `このサイトの目安 ${pass.target}${u}`,
    distanceText,
    summaryText: provisional
      ? `${pass.value}${u}（参考・1回分）・${distanceText}`
      : `最近${count}回の平均 ${pass.value}${u}・${distanceText}`,
    provisional,
    reached: diff <= 0,
    note: passNote(exam, pass),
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
  // G検定は、記録では "gk"、入口の一覧では "g-kentei" なので読みかえてから探す（2026-12-13。
  // 読みかえないと見つからず、ホームの「いま取り組んでいる試験」に空のます目ができていた）
  const id = roadmapIdOfExam(exam);
  return EXAMS.find((e) => e.id === id);
}

/** 試験の短い名前（「解いている途中」のカードに小さく添える。長い正式名だと、カードの中で何行にもなるため） */
const SHORT_LABELS: Record<PortalExamId, string> = {
  fe: "基本情報",
  sc: "支援士",
  aif: "AWS AI",
  clf: "CLF",
  saa: "SAA",
  aib: "AIB",
  gk: "G検定", // 2026-12-13 の GK-4
  pyj: "Python 実践", // 2026-12-15 の PY-4
  dva: "DVA", // 2026-12-21（AWS デベロッパー アソシエイト。SAA と同じく試験コードの頭の3文字）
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
// gk（G検定。2026-12-13）は記録が残る。入口の一覧の id は "g-kentei" なので、examIdOfRoadmap で "gk" に読みかえてから調べる
// pyj（Python 3 実践試験。2026-12-15 の PY-4）も記録が残る。道の id も "pyj"。公開（PY-6）までは道で planned なので、入口には出ない
// dva（AWS デベロッパー アソシエイト。2026-12-21）も記録が残る。道の id も "dva"。問題がそろって公開するまでは道で planned なので、入口には出ない
const RECORDED: Record<PortalExamId, true> = { fe: true, sc: true, clf: true, aif: true, saa: true, aib: true, gk: true, pyj: true, dva: true };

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
  return exams.filter((e) => e.status === "open" && isRecordedExam(examIdOfRoadmap(e.id)) && !started.has(examIdOfRoadmap(e.id)));
}

/**
 * 登録なしで使う試験（記録がアカウントに残らないので、マイページに出ない試験。共通テストなど）。
 * 「どうしてここに出ないのか」を一文で伝えるために使います。
 *
 * @param exams 試験の一覧（ふつうは EXAMS）
 * @returns 公開中で、記録がアカウントに残らない試験の情報
 */
export function guestOnlyExams(exams: ExamEntry[] = EXAMS): ExamEntry[] {
  return exams.filter((e) => e.status === "open" && e.id !== "sme" && !isRecordedExam(examIdOfRoadmap(e.id)));
}

/**
 * 入口の一覧（道）の試験の ID を、記録・API の試験の ID にする（2026-12-13 の GK-6。roadmapIdOfExam の逆）。
 * G検定だけは、道では "g-kentei"、記録では短い "gk" なので読みかえる。ほかの試験は同じ文字。
 * これがないと、G検定が「記録が残らない試験」（共通テストと同じ）として扱われてしまう。
 *
 * @param id 入口の一覧の試験の ID（exams.ts の id）
 * @returns 記録・API の試験の ID
 */
export function examIdOfRoadmap(id: string): string {
  return id === "g-kentei" ? "gk" : id;
}

/**
 * 記録が残る試験の一覧の項目から、カードの見た目に使う値（絵柄の大きな文字・試験の色）を作る（2026-12-13）。
 * 色の名前（--color-exam-◯◯）と大きな文字は、記録の ID（G検定は "gk"）で決まっているため、
 * 一覧の ID（"g-kentei"）のまま使うと、色が付かず「G-KENTEI」と出てしまう。
 *
 * @param entry 試験の一覧の項目
 * @returns mark（大きな文字。例 "GK"）・color（CSS の色の指定）・exam（記録の ID）
 */
export function examLook(entry: ExamEntry): { mark: string; color: string; exam: PortalExamId | "sme" } {
  if (entry.id === "sme") return { mark: "SME", color: "var(--color-cat-biz)", exam: "sme" };
  const exam = examIdOfRoadmap(entry.id) as PortalExamId;
  return { mark: exam.toUpperCase(), color: `var(--color-exam-${exam})`, exam };
}

/**
 * 記録の試験の ID を、ページの絵柄（packages/ui の ExamArt）の模様の名前にする（2026-12-13 の GK-4）。
 * G検定（gk）・Python 3 実践試験（pyj。2026-12-15）・AWS デベロッパー アソシエイト（dva。2026-12-21）は、まだ絵柄の模様がない
 * （packages/cert-ui の artMotifOf と同じ）ので undefined（模様なしで出す）。
 * ほかの試験は、記録の ID と模様の名前が同じ文字。
 *
 * @param exam 記録の試験の ID
 * @returns 模様の名前。ない試験は undefined
 */
export function artMotifOfExam(exam: PortalExamId | "sme"): ArtMotif | undefined {
  return exam === "gk" || exam === "pyj" || exam === "dva" || exam === "sme" ? undefined : exam;
}

/**
 * 記録の試験の ID を、道（packages/roadmap）の試験の ID にする（2026-12-13 の GK-4）。
 * G検定だけは、記録では短い "gk"、道では先に予定として入っていた "g-kentei" なので読みかえる（packages/cert-ui の roadmapExamOf と同じ）。
 *
 * @param exam 記録の試験の ID
 * @returns 道の試験の ID
 */
export function roadmapIdOfExam(exam: PortalExamId): RoadmapExamId {
  return exam === "gk" ? "g-kentei" : exam;
}
