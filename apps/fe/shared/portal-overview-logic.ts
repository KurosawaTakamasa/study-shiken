/*
  ================================================================
  入口（study-shiken.com）のマイページの集計（2026-11-29。docs/spec/10-multi-exam.md 9-11）
  ================================================================
  Lambda getPortalOverview（amplify/functions/portal-get-overview）が DB から読んだ本人の記録を、
  入口のマイページに出す形（shared/portal-overview.ts の PortalOverview）にまとめます。
  DB に触れない純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）なので、
  portal-overview-logic.test.ts で単体テストしています。

    feOverview      … 基本情報の1枚分（受験の数・最近の正答率・合格の目安・苦手な細かい分野・次にやること）
    aifOverview     … AWS AI の1枚分（同じ項目。苦手は5つの分野）
    certOverview    … AWS 認定 CLF・SAA の1枚分（AWS AI と同じ決まり。試験の設定 ExamSpec を受け取る。AWS-7）
    portalOverview  … 2枚と連続学習日数をまとめる（勉強していない試験は入れない）
    mockGauge       … 合格の目安のゲージの値（最近の模擬試験3回の平均と幅。2026-12-06 H-4）

  ■ 合格の目安のゲージ（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-4・5章）
    それまでは「いちばん新しい模擬試験1回」の値で計っていました。1回の値は、回のむずかしさや、その日の調子でぶれるので、
    最近の模擬試験（新しいほうから最大3回）の平均と、その幅（いちばん低い回〜高い回）にしました。
    練習の回は入れません（練習は1つの分野だけで、問題数も本番と違い、合格の目安と比べられないため）。

  ■ 各試験のマイページと同じ考え方にする
    「苦手」「次にやること」の決め方は、それぞれのサイトのマイページと同じにします。
    入口と試験のサイトで違うことを勧めると、利用者が迷うためです。
      基本情報 … src/components/mypage/NextActions.tsx（解き直し → 苦手な分野の1問ずつ → まだ受けていない最初の模擬試験）
      AWS AI  … apps/aif/src/components/mypage/MyPageView.tsx（苦手な分野の練習 → まだ受けていない最初の模擬試験）
                 に、基本情報にならって「間違えた問題の解き直し」を先頭に足したもの
    画面の部品（NextActions.tsx）は Next.js の書き方（@/ で始まる読み込み）を使っていて Lambda から読めないので、
    同じ決まりをここに書き直しています。決まりを変えるときは、両方を直してください。
*/

import { domainName } from "@study-shiken/aif-core/domains";
import { summarizeMyStats, type AttemptRecord } from "@study-shiken/aif-core/my-stats";
import type { AifSet } from "@study-shiken/aif-core/sets";
import { lastResults, type HistoryRow as AifHistoryRow } from "@study-shiken/aif-core/single";
import { domainName as certDomainName, type ExamSpec } from "@study-shiken/cert-core/exam-spec";
import { summarizeMyStats as summarizeCertStats, type AttemptRecord as CertAttemptRecord } from "@study-shiken/cert-core/my-stats";
import type { CertSet } from "@study-shiken/cert-core/sets";
import type { HistoryRow as CertHistoryRow } from "@study-shiken/cert-core/single";

import { SITE_ORIGIN as FE_SITE_ORIGIN } from "./brand";
import { SCORING_RULES, type ExamMode } from "./grading";
import { isWeak, tallyAnswers, WEAK_MIN_TOTAL } from "./my-stats";
import { firstUntakenSet } from "./next-set";
import type { PortalExamOverview, PortalOverview } from "./portal-overview";
import type { HistoryRow, QuestionMeta } from "./single-mode";
import { singleHref } from "./single-query";
import type { StreakView } from "./streak";
import { SUB_CATEGORY_LABELS, type SubCategory } from "./types/question";

// ---------------------------------------------------------------
// 決まった値
// ---------------------------------------------------------------

/**
 * 「次にやること」のリンクの先（各試験のサイトの本番の URL）。
 * Lambda では、環境変数 FE_ORIGIN・AIF_ORIGIN があればそちらを使います（sandbox・dev のため。amplify/backend.ts）。
 * AWS AI の URL は apps/aif/src/lib/brand.ts の SITE_ORIGIN と同じです（apps/aif は別のアプリなので、ここに書き写しています）。
 */
export const DEFAULT_ORIGINS = {
  fe: FE_SITE_ORIGIN,
  aif: "https://study-shiken.com/aif",
  // AWS 認定 CLF・SAA（AWS-7。docs/spec/13-aws-clf-saa.md 1章 Q2 で決めたドメイン）
  // 2026-12-20 に study-shiken.com/clf/ へ移した（docs/spec/23-path-migration.md の PM-2）
  clf: "https://study-shiken.com/clf",
  saa: "https://study-shiken.com/saa",
  // AWS 認定 AI Business Strategist（2026-12-03。docs/spec/16-aws-aib.md）
  aib: "https://study-shiken.com/aib",
  // 情報処理安全確保支援士 科目A-2（2026-12-05。docs/spec/15-sc.md）
  sc: "https://study-shiken.com/sc",
  // G検定（2026-12-13 の GK-4。docs/spec/21-g-kentei.md 1章の決定 Q1）
  gk: "https://study-shiken.com/gkentei",
  // Python 3 エンジニア認定実践試験（2026-12-15 の PY-4。docs/spec/22-python-jissen.md の冒頭の決定 Q1）
  pyj: "https://study-shiken.com/python-jissen",
  // AWS 認定 デベロッパー アソシエイト（2026-12-21。docs/spec/25-aws-dva.md）。SAA と同じく study-shiken.com/dva/ に置く
  dva: "https://study-shiken.com/dva",
} as const;

/**
 * 「最近の正答率」に使う解答の数（新しいほうから。2026-12-14 から。前は「受験5回」）。
 * 50問は、模擬試験の半分ほど・1問ずつなら数日分。少なすぎると1問ごとに大きくゆれ、多すぎると今の力が見えにくいため。
 */
export const RECENT_ANSWERS = 50;

/** 合格の目安のゲージに使う模擬試験の数（新しいほうから。2026-12-06 H-4） */
export const RECENT_MOCKS = 3;

/**
 * AWS AI の本番の合格スコア（100〜1,000 の換算スコア）。
 * AWS AI の値は aif-core に試験の設定がないので、ここに置きます（CLF・SAA・AIB は cert-core の ExamSpec の scaledPassScore）。
 * 出典：AWS Certified AI Practitioner (AIF-C01) の試験ガイドの「試験の結果」（合格スコアは 700。2026-12-06 に確かめた）
 */
export const AIF_SCALED_PASS_SCORE = 700;

/** 「次にやること」の最大の数（各試験のマイページと同じ） */
export const MAX_NEXT = 3;

/**
 * AWS AI の合格の目安（模擬試験の正答率 %）。
 * 本番の合格点 700/1000 はスケールスコア（問題の難しさで調整した点）で、計算方法が公開されていないため、
 * 「このサイトの目安」として正答率 70% にしています（2026-11-29 開発者の決定。10-multi-exam.md 9-11）。
 */
export const AIF_PASS_RATE = 70;

/** 基本情報の合格ライン（1000点満点の 600点）。採点の決まり（shared/grading.ts）から取り、2か所に数字を書かない */
const FE_PASS_LINE = (() => {
  const rule = SCORING_RULES.mock;
  // 模擬試験は必ず点数で採点する決まり。万一 "count" に変わったら、型チェックではなくここで気づけるようにする
  if (rule.kind !== "points") throw new Error("模擬試験の採点が点数になっていません");
  return rule.passLine;
})();

// ---------------------------------------------------------------
// 小さな道具
// ---------------------------------------------------------------

/**
 * 日時（ISO 形式）の中から、いちばん新しいものを返す。
 * ISO 形式の日時は、文字の順に並べると時刻の順になるので、文字として比べています。
 *
 * @param times 日時の一覧
 * @returns いちばん新しい日時。1つもなければ null
 */
function latest(times: readonly string[]): string | null {
  let max: string | null = null;
  for (const t of times) if (max === null || t > max) max = t;
  return max;
}

/**
 * 最近の正答率：解答の記録のうち、新しいほうから RECENT_ANSWERS 問の正答率（0〜100 の整数）。
 *
 * 2026-12-14 開発者の指摘「1問ずつを解いている場合は解いていないことになってしまう」で、数え方を変えました。
 * 前は「最近5回の受験（模擬試験と練習）の平均」で、1問ずつだけ解いている人は、いつまでも「まだ」でした。
 * 解答の記録（AnswerHistory など）には、模擬試験・練習・1問ずつのどの答えも入っているので、
 * これを数えれば、どの解き方でも同じように正答率が出ます。
 *
 * @param history 解答の記録（並び順は問わない）
 * @returns 正答率（整数）。1問も解いていなければ null
 */
export function recentAnswerRate(history: readonly { correct: boolean; answeredAt: string }[]): number | null {
  if (history.length === 0) return null;
  // ISO 形式の日時は、文字の順が時刻の順なので、文字として比べて新しい順に並べる（元の配列は変えない）
  const recent = [...history].sort((a, b) => b.answeredAt.localeCompare(a.answeredAt)).slice(0, RECENT_ANSWERS);
  const correct = recent.filter((h) => h.correct).length;
  return Math.round((correct / recent.length) * 100);
}

/**
 * 合格の目安のゲージの値を作る（最近の模擬試験の平均と幅）。
 *
 *   0回（練習だけ・1問ずつだけを含む）… null（画面は「模擬試験を解くと出ます」）
 *   1〜3回 … その回の平均（整数に丸める）・いちばん低い値・高い値・回数
 *   4回以上 … 新しいほうから3回だけを使う（古い回は入れない。今の力に近い値にするため）
 *
 * @param mockValues 模擬試験の値（得点か正答率）。新しい順に並べたもの
 * @param unit 値の単位（基本情報は "点"、ほかは "%"）
 * @param target このサイトの目安（基本情報 600点、AWS AI 70% など）
 * @param scaledPassScore 本番の合格スコア（AWS 認定だけ。ほかは渡さない）
 * @returns ゲージの値。模擬試験がなければ null
 */
export function mockGauge(
  mockValues: readonly number[],
  unit: "点" | "%",
  target: number,
  scaledPassScore?: number,
): PortalExamOverview["pass"] {
  const recent = mockValues.slice(0, RECENT_MOCKS);
  if (recent.length === 0) return null;
  return {
    unit,
    value: Math.round(recent.reduce((sum, v) => sum + v, 0) / recent.length),
    target,
    basis: "recent-mocks",
    mockCount: recent.length,
    min: Math.min(...recent),
    max: Math.max(...recent),
    // 換算スコアのない試験（基本情報・SC）では、項目そのものを作らない（返す JSON を小さく、意味をはっきりさせるため）
    ...(scaledPassScore !== undefined ? { scaledPassScore } : {}),
  };
}

// ---------------------------------------------------------------
// 基本情報
// ---------------------------------------------------------------

/** 基本情報の受験1回分（Attempt のうち、集計に使う項目） */
export type FeAttempt = {
  setId: string;
  mode: ExamMode;
  correctCount: number;
  total: number;
  score: number | null; // 模擬試験の得点（練習は null）
  submittedAt: string;
};

/** feOverview が受け取るもの（Lambda が DB から読んだ本人の記録） */
export type FeInput = {
  attempts: readonly FeAttempt[]; //            本人の受験（並び順は問わない）
  history: readonly HistoryRow[]; //            本人の解答の記録（模擬試験・練習・1問ずつのすべて。AnswerHistory）
  metas: readonly QuestionMeta[]; //            問題の分類（細かい分野を出すため）
  mockSets: readonly { id: string; title: string }[]; // 模擬試験の回（第1回から）
  origin: string; //                            基本情報のサイトの URL（例："https://study-shiken.com/fe"）
};

/**
 * 基本情報の1枚分をまとめる。
 *
 * @param input 本人の記録と、模擬試験の回の一覧、サイトの URL
 * @returns 1枚分。1問も解いていなければ（受験も解答の記録もなければ）null（勉強していない試験は出さない決まり）
 */
export function feOverview(input: FeInput): PortalExamOverview | null {
  const { attempts, history, metas } = input;
  if (attempts.length === 0 && history.length === 0) return null;

  const sorted = [...attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)); // 新しい順
  // 模擬試験の得点（新しい順）。得点の入っていない古い記録は使わない
  const mockScores = sorted.filter((a) => a.mode === "mock" && typeof a.score === "number").map((a) => a.score as number);

  /*
    苦手な分野：細かい分野別の正答率（苦手な順。tallyAnswers）のうち、5問以上解いた最初のもの。
    「次にやること」に出すのは、それがマイページの「▲苦手」の条件（isWeak。60%未満）にも合うときだけにします
    （基本情報のマイページと同じ）。苦手の欄は、60%以上でも「いちばん低い分野」として出します（型の説明どおり）。
  */
  const { bySubCategory } = tallyAnswers(history, metas);
  const weakest = bySubCategory.find((s) => s.total >= WEAK_MIN_TOTAL);

  return {
    exam: "fe",
    answeredCount: history.length,
    attemptCount: attempts.length,
    lastStudiedAt: latest([...attempts.map((a) => a.submittedAt), ...history.map((h) => h.answeredAt)]),
    recentRate: recentAnswerRate(history),
    pass: mockGauge(mockScores, "点", FE_PASS_LINE),
    weak: weakest ? { label: SUB_CATEGORY_LABELS[weakest.key], rate: Math.round(weakest.rate * 100) } : null,
    next: feNext(input, sorted, weakest && isWeak(weakest) ? weakest.key : null),
  };
}

/**
 * 基本情報の「次にやること」（src/components/mypage/NextActions.tsx と同じ決まり）。
 *
 * @param input feOverview が受け取ったもの
 * @param sorted 受験（新しい順）
 * @param weakSub 勧める苦手な細かい分野（なければ null）
 * @returns リンク（大事な順に最大3つ）
 */
function feNext(
  input: FeInput,
  sorted: readonly FeAttempt[],
  weakSub: SubCategory | null,
): PortalExamOverview["next"] {
  const { history, metas, mockSets, origin } = input;
  const next: PortalExamOverview["next"] = [];

  /*
    1. 間違えた問題の解き直し：まだ克服していない問題の数。
       shared/my-stats.ts の wrongQuestions と同じく、間違えた記録がすべて「克服済み」になった問題は数えず、
       問題プールにない問題（廃棄した問題など）も数えません。
  */
  const inPool = new Set(metas.map((m) => m.id));
  const notOvercome = new Set(
    history.filter((h) => !h.correct && !h.overcome && inPool.has(h.questionId)).map((h) => h.questionId),
  );
  if (notOvercome.size > 0) {
    next.push({ label: `間違えた${notOvercome.size}問を解き直す`, href: `${origin}${singleHref({ tab: "retry" })}` });
  }

  // 2. 苦手な分野を1問ずつ（1問ずつモードを、その分野を選んだ状態で開く。?sub= の決まりは shared/single-query.ts）
  if (weakSub) {
    next.push({
      label: `苦手な「${SUB_CATEGORY_LABELS[weakSub]}」を1問ずつ解く`,
      href: `${origin}${singleHref({ sub: weakSub })}`,
    });
  }

  /*
    3. まだ受けていない最初の模擬試験。
       基本情報のマイページは「1回も受けていない人」には出しません（概要の欄に「模擬試験を受ける」があるため）。
       入口のマイページにはその欄がないので、1問ずつだけ解いている人にも、ここで第1回を勧めます。
  */
  const nextId = firstUntakenSet(
    mockSets.map((s) => s.id),
    sorted.map((a) => a.setId),
  );
  const mock = mockSets.find((s) => s.id === nextId);
  if (mock) next.push({ label: `${mock.title}を解く`, href: `${origin}/sets/${encodeURIComponent(mock.id)}` });

  return next.slice(0, MAX_NEXT);
}

// ---------------------------------------------------------------
// AWS AI プラクティショナー
// ---------------------------------------------------------------

/** aifOverview が受け取るもの（Lambda が DB から読んだ本人の記録） */
export type AifInput = {
  attempts: readonly AttemptRecord[]; //  本人の受験（AifAttempt。並び順は問わない）
  history: readonly AifHistoryRow[]; //   本人の解答の記録（模擬試験・練習・1問ずつのすべて。AifAnswerHistory）
  sets: readonly Pick<AifSet, "id" | "mode" | "domain" | "number" | "title">[]; // 回の一覧（Lambda に同梱した aif-pool.json）
  origin: string; //                      AWS AI のサイトの URL（例："https://study-shiken.com/aif"）
};

/**
 * AWS AI の1枚分をまとめる。
 *
 * @param input 本人の記録と、回の一覧、サイトの URL
 * @returns 1枚分。1問も解いていなければ null
 */
export function aifOverview(input: AifInput): PortalExamOverview | null {
  const { attempts, history, sets, origin } = input;
  if (attempts.length === 0 && history.length === 0) return null;

  // 分野別の正答率と、いちばん苦手な分野は、AWS AI のマイページと同じ集計（summarizeMyStats）を使う
  const stats = summarizeMyStats(attempts);
  const sorted = stats.history; // 新しい順
  const mockRates = sorted.filter((a) => a.mode === "mock").map((a) => a.rate); // 模擬試験の正答率（新しい順）
  const weakDomain = stats.weakestDomain;
  const weakScore = stats.byDomain.find((d) => d.domain === weakDomain);

  const next: PortalExamOverview["next"] = [];

  /*
    1. 間違えた問題の解き直し：最後に解いたときに間違えた問題の数（AWS AI には「克服済み」の印がないので、
       同じ問題をあとで正解していれば数えない）。リンクは1問ずつのモード（/single）。
       /single は今は URL で出し方を選べない（?order= などがない）ので、開いたあとに「間違えた問題だけ」を選んでもらう。
  */
  const stillWrong = [...lastResults(history).values()].filter((r) => !r.correct).length;
  if (stillWrong > 0) next.push({ label: `間違えた${stillWrong}問を1問ずつ解き直す`, href: `${origin}/single` });

  /*
    2. 苦手な分野の練習：その分野の練習の回のうち、まだ受けていない最初の回（全部受けていれば第1回）。
       AWS AI のマイページは分野の第1回を勧めているが、入口では受けていない回を先にする（同じ回のくり返しを避ける）。
  */
  const taken = sorted.map((a) => a.setId);
  if (weakDomain !== null) {
    const practices = sets.filter((s) => s.mode === "practice" && s.domain === weakDomain).sort((a, b) => a.number - b.number);
    const id = firstUntakenSet(
      practices.map((s) => s.id),
      taken,
    ) ?? practices[0]?.id;
    if (id) {
      next.push({ label: `苦手な「${domainName(weakDomain)}」を練習する`, href: `${origin}/sets/${encodeURIComponent(id)}` });
    }
  }

  // 3. まだ受けていない最初の模擬試験
  const mocks = sets.filter((s) => s.mode === "mock").sort((a, b) => a.number - b.number);
  const mockId = firstUntakenSet(
    mocks.map((s) => s.id),
    taken,
  );
  const mock = mocks.find((s) => s.id === mockId);
  if (mock) next.push({ label: `${mock.title}を解く`, href: `${origin}/sets/${encodeURIComponent(mock.id)}` });

  return {
    exam: "aif",
    answeredCount: history.length,
    attemptCount: attempts.length,
    lastStudiedAt: latest([...attempts.map((a) => a.submittedAt), ...history.map((h) => h.answeredAt)]),
    recentRate: recentAnswerRate(history),
    pass: mockGauge(mockRates, "%", AIF_PASS_RATE, AIF_SCALED_PASS_SCORE),
    weak: weakDomain !== null && weakScore ? { label: domainName(weakDomain), rate: weakScore.rate } : null,
    next: next.slice(0, MAX_NEXT),
  };
}

// ---------------------------------------------------------------
// AWS 認定（クラウドプラクティショナー・ソリューションアーキテクト アソシエイト。AWS-7）
// ---------------------------------------------------------------

/** certOverview が受け取るもの（Lambda が DB から読んだ本人の、その試験の記録） */
export type CertInput = {
  spec: ExamSpec; //                                  試験の設定（分野の名前・合格の目安）
  attempts: readonly CertAttemptRecord[]; //          本人の受験（CertAttempt のうち、この試験の行。並び順は問わない）
  history: readonly CertHistoryRow[]; //              本人の解答の記録（この試験の行。模擬試験・練習・1問ずつのすべて）
  sets: readonly Pick<CertSet, "id" | "mode" | "domain" | "number" | "title">[]; // 回の一覧（Lambda に同梱した <試験>-pool.json）
  origin: string; //                                  その試験のサイトの URL（例："https://clf.study-shiken.com"）
};

/**
 * AWS 認定の試験1つ分の1枚をまとめる。
 * 決まりは AWS AI（aifOverview）と同じです（解き直し → 苦手な分野の練習 → まだ受けていない最初の模擬試験）。
 * 違うのは、分野の名前と合格の目安を、試験の設定（spec）から取ることだけです（CLF 70%・SAA 72%）。
 *
 * @param input 本人の記録と、試験の設定・回の一覧・サイトの URL
 * @returns 1枚分。1問も解いていなければ null
 */
export function certOverview(input: CertInput): PortalExamOverview | null {
  const { spec, attempts, history, sets, origin } = input;
  /*
    G検定（gk）は、試験の設定だけ先に足したとき（2026-12-12）はここで null にしていた。
    サイトと API を作った GK-4（2026-12-13）で、ほかの試験と同じく1枚を作るようにした（PortalExamId に gk を足した）。
    入口の画面に出るのは、入口の試験の一覧（roadmap の g-kentei）が公開（GK-6）になってから（入口の examEntry が見つけられないうちは出さない）。
  */
  /*
    Python 3 実践試験（pyj）も、試験の設定だけ先に足したとき（2026-12-15 の PY-1）はここで null にしていた。
    サイトと API を作った PY-4（2026-12-15）で、G検定と同じく1枚を作るようにした（PortalExamId に pyj を足した）。
    入口の画面に出るのは、道の pyj が公開（PY-6）になってから。
  */
  const exam = spec.id;
  if (attempts.length === 0 && history.length === 0) return null;

  const stats = summarizeCertStats(spec, attempts);
  const sorted = stats.history; // 新しい順
  const mockRates = sorted.filter((a) => a.mode === "mock").map((a) => a.rate); // 模擬試験の正答率（新しい順）
  const weakDomain = stats.weakestDomain;
  const weakScore = stats.byDomain.find((d) => d.domain === weakDomain);

  const next: PortalExamOverview["next"] = [];

  // 1. 間違えた問題の解き直し（最後に解いたときに間違えた問題の数。リンクは1問ずつのモード）
  const stillWrong = [...lastResults(history).values()].filter((r) => !r.correct).length;
  if (stillWrong > 0) next.push({ label: `間違えた${stillWrong}問を1問ずつ解き直す`, href: `${origin}/single` });

  // 2. 苦手な分野の練習：その分野の練習の回のうち、まだ受けていない最初の回（全部受けていれば第1回）
  const taken = sorted.map((a) => a.setId);
  if (weakDomain !== null) {
    const practices = sets.filter((s) => s.mode === "practice" && s.domain === weakDomain).sort((a, b) => a.number - b.number);
    const id = firstUntakenSet(
      practices.map((s) => s.id),
      taken,
    ) ?? practices[0]?.id;
    if (id) {
      next.push({
        label: `苦手な「${certDomainName(spec, weakDomain)}」を練習する`,
        href: `${origin}/sets/${encodeURIComponent(id)}`,
      });
    }
  }

  // 3. まだ受けていない最初の模擬試験
  const mocks = sets.filter((s) => s.mode === "mock").sort((a, b) => a.number - b.number);
  const mockId = firstUntakenSet(
    mocks.map((s) => s.id),
    taken,
  );
  const mock = mocks.find((s) => s.id === mockId);
  if (mock) next.push({ label: `${mock.title}を解く`, href: `${origin}/sets/${encodeURIComponent(mock.id)}` });

  return {
    exam,
    answeredCount: history.length,
    attemptCount: attempts.length,
    lastStudiedAt: latest([...attempts.map((a) => a.submittedAt), ...history.map((h) => h.answeredAt)]),
    recentRate: recentAnswerRate(history),
    // 本番の合格スコアは試験の設定から（SAA は 720。SC は換算スコアでないので undefined）
    pass: mockGauge(mockRates, "%", spec.passRate, spec.scaledPassScore),
    weak: weakDomain !== null && weakScore ? { label: certDomainName(spec, weakDomain), rate: weakScore.rate } : null,
    next: next.slice(0, MAX_NEXT),
  };
}

// ---------------------------------------------------------------
// まとめ
// ---------------------------------------------------------------

/**
 * 連続学習日数と、試験ごとの1枚分をまとめる。
 *
 * @param streak 連続学習日数（shared/streak.ts の displayStreak の値。UserStats がまだなければ null）
 * @param exams 試験ごとの1枚分（基本情報 → AWS AI の順。勉強していない試験は null）
 * @returns getPortalOverview の返り値
 */
export function portalOverview(
  streak: StreakView | null,
  exams: readonly (PortalExamOverview | null)[],
): PortalOverview {
  return {
    // 画面に要らない ifStudyToday は返さない（返す形は shared/portal-overview.ts の型のとおり）
    streak: streak ? { current: streak.current, longest: streak.longest, studiedToday: streak.studiedToday } : null,
    exams: exams.filter((e): e is PortalExamOverview => e !== null),
  };
}
