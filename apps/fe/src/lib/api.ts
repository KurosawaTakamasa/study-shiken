/*
  ================================================================
  画面から呼ぶ API（Lambda で作ったカスタム操作）をまとめたもの
  ================================================================
  amplify/data/resource.ts で定義した getSet・startSession などを、画面から呼ぶための関数です。
  ブラウザ側の部品（"use client"）からだけ使います。

  ■ だれとして呼ぶか（authMode）
    ログインしている人 … userPool（Cognito のログイン情報を付けて呼ぶ）
    ゲスト            … identityPool（ゲスト用の一時的な権限で呼ぶ）
    どちらで呼んでも、本当に使ってよいかは Lambda が判断します。

  ■ JSON の返り値
    カスタム操作の返り値は JSON（a.json）にしているので、文字列で届くことがあります。
    parseJson で、文字列ならオブジェクトに直してから使います。
*/

import type { SingleOrder } from "../../shared/single-mode";
import { fetchAuthSession } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";

import type { Schema } from "../../amplify/data/resource";
import type { DailyQuestionResponse } from "../../shared/daily-question";
import type { ReportCategory, ReportRow, ReportStatus } from "../../shared/feedback";
import type { ShareCardContent } from "../../shared/share-card";
import type { PoolCounts, QuestionProgress } from "../../shared/single-mode";
import type { StreakState } from "../../shared/streak";
import type { DiaryEntry, StudyDiaryMonth } from "../../shared/study-diary";
import type { MySettings, MyStats, ReviewResponse } from "../../shared/types/mypage";
import type {
  Choice,
  Difficulty,
  QuestionBody,
  QuestionKey,
  SubCategory,
} from "../../shared/types/question";
import type { AttemptResult, ExamSetForClient, GuestResult } from "@/types/exam";

/*
  generateClient ＝ スキーマ（Schema）の型に合わせて、API を呼ぶための道具を作る関数。
  client.queries.getSet(...) のように、型の付いた形で呼べるようになります。
*/
const client = generateClient<Schema>();

type AuthMode = "userPool" | "identityPool";

/** 今ログインしているか（ログイン情報＝ID トークンがあるか） */
export async function isSignedIn(): Promise<boolean> {
  try {
    const session = await fetchAuthSession();
    return !!session.tokens?.idToken;
  } catch {
    return false;
  }
}

/** ログインしていれば userPool、していなければ identityPool */
async function currentAuthMode(): Promise<AuthMode> {
  return (await isSignedIn()) ? "userPool" : "identityPool";
}

/** JSON の返り値を、オブジェクトに直す */
function parseJson<T>(data: unknown): T {
  return (typeof data === "string" ? JSON.parse(data) : data) as T;
}

/**
 * API の結果から、データを取り出す。エラーなら、Lambda が付けたメッセージで例外にする。
 * （Lambda で throw new Error("…") したメッセージが、errors[0].message に入って届く）
 */
function unwrap<T>(res: { data?: unknown; errors?: { message: string }[] }): T {
  if (res.errors && res.errors.length > 0) throw new Error(res.errors[0].message);
  if (res.data === null || res.data === undefined) throw new Error("サーバーから結果が返りませんでした");
  return parseJson<T>(res.data);
}

/** セットの問題本文を受け取る（正解・解説は含まない） */
export async function fetchSet(setId: string): Promise<ExamSetForClient> {
  const res = await client.queries.getSet({ setId }, { authMode: await currentAuthMode() });
  return unwrap<ExamSetForClient>(res);
}

/** ゲストの採点（無料セットのみ） */
export async function submitGuest(setId: string, answers: (Choice | null)[], durationSec: number): Promise<GuestResult> {
  const res = await client.mutations.submitGuestAttempt(
    { setId, answers: JSON.stringify(answers), durationSec },
    { authMode: await currentAuthMode() },
  );
  return unwrap<GuestResult>(res);
}

/** createShareCard の返り値（M12） */
export type CreatedShareCard = {
  /** カードの ID。/share/<ID> がシェアのページになる */
  shareId: string;
  /** カードの中身（サーバーが、保存済みの結果かトークンから作ったもの） */
  card: ShareCardContent;
};

/**
 * SNS シェアの結果カードを作る（M12。同じ結果なら、何回呼んでも同じカード）。
 * ログインした人は受験ID、ゲストは採点のときに受け取ったトークンを渡す。
 * 点数などの数値は渡さない（サーバーが記録やトークンから取る。画面の値は書き換えられるため）。
 *
 * @param source { attemptId } か { token } のどちらか
 */
export async function createShareCard(source: { attemptId: string } | { token: string }): Promise<CreatedShareCard> {
  const res = await client.mutations.createShareCard(source, { authMode: await currentAuthMode() });
  return unwrap<CreatedShareCard>(res);
}

/** startSession の返り値 */
export type StartedSession = {
  sessionId: string;
  setId: string;
  title: string;
  mode: "mock" | "practice";
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
};

/** ログインユーザーの解答セッションを始める（終了時刻はサーバーが決める） */
export async function startUserSession(setId: string, minutes: number | null): Promise<StartedSession> {
  const res = await client.mutations.startSession({ setId, minutes }, { authMode: "userPool" });
  return unwrap<StartedSession>(res);
}

/** 解答中のセッション（サーバーに保存されているもの） */
export type ServerSession = {
  id: string;
  setId: string;
  startedAt: string;
  deadline: string | null;
  answers: (Choice | null)[];
  flags: boolean[];
  current: number;
  status: "in_progress" | "submitted";
};

/**
 * 本人の解答セッションを読む。なければ null。
 * ExamSession は「本人だけが読める」認可ルールなので、他人のセッションIDを指定しても読めない。
 */
export async function getUserSession(sessionId: string): Promise<ServerSession | null> {
  const res = await client.models.ExamSession.get({ id: sessionId }, { authMode: "userPool" });
  const s = res.data;
  if (!s) return null;
  return {
    id: s.id,
    setId: s.setId,
    startedAt: s.startedAt,
    deadline: s.deadline ?? null,
    answers: parseJson<(Choice | null)[]>(s.answers),
    flags: parseJson<boolean[]>(s.flags),
    current: s.current ?? 0,
    status: s.status === "submitted" ? "submitted" : "in_progress",
  };
}

/** このセットで解答中の、本人のセッションを探す（開始画面の「続きから再開」に使う）。なければ null */
export async function findInProgressSession(setId: string): Promise<{ id: string } | null> {
  const res = await client.models.ExamSession.list({
    filter: { setId: { eq: setId }, status: { eq: "in_progress" } },
    authMode: "userPool",
  });
  return res.data[0] ? { id: res.data[0].id } : null;
}

/** 途中保存 */
export async function saveUserSession(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
  current: number,
): Promise<void> {
  const res = await client.mutations.saveSession(
    { sessionId, answers: JSON.stringify(answers), flags: JSON.stringify(flags), current },
    { authMode: "userPool" },
  );
  unwrap(res);
}

/** 提出して採点を受ける */
export async function submitUserAttempt(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
): Promise<AttemptResult> {
  const res = await client.mutations.submitAttempt(
    { sessionId, answers: JSON.stringify(answers), flags: JSON.stringify(flags) },
    { authMode: "userPool" },
  );
  return unwrap<AttemptResult>(res);
}

// ---------------------------------------------------------------
// セット一覧の「前回の得点」（M3）
// ---------------------------------------------------------------

/** 受験1回分の記録のうち、一覧の表示に使う項目 */
export type MyAttempt = {
  setId: string;
  correctCount: number;
  total: number;
  score: number | null;
  submittedAt: string;
};

/**
 * 本人の受験の記録をすべて読む（ログインユーザーのみ）。
 * Attempt は「本人だけが読める」認可ルールなので、ほかの人の記録は返りません。
 * 1回で返る件数には上限があるので、続き（nextToken）がなくなるまでくり返します。
 */
export async function listMyAttempts(): Promise<MyAttempt[]> {
  const all: MyAttempt[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await client.models.Attempt.list({
      authMode: "userPool",
      selectionSet: ["setId", "correctCount", "total", "score", "submittedAt"],
      limit: 1000,
      nextToken,
    });
    for (const a of res.data) all.push({ ...a, score: a.score ?? null });
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

// ---------------------------------------------------------------
// 1問ずつモード・間違えた問題の解き直し（M3。ログインユーザーのみ）
// ---------------------------------------------------------------

/**
 * 1問ずつモードの絞り込みの条件（null は「すべて」）と、出し方（2026-11-29。shared/single-mode.ts の SINGLE_ORDERS）。
 *
 * 2026-12-01 の UI の見直しで、細かい分野・難易度を「いくつでも」選べるようにしたので、条件は一覧（配列）で送ります。
 * Lambda には1つの値の引数（category・subCategory・difficulty）も残っていますが、この画面では使いません。
 * 空の一覧（何も選んでいない）は、Lambda が断ります。画面でも、何も選んでいないときは開始できないようにしています。
 */
export type SingleFilter = {
  subCategories: SubCategory[] | null;
  difficulties: Difficulty[] | null;
  order: SingleOrder;
};

/** Lambda getQuestions の返り値 */
export type SingleQuestions = {
  total: number;
  counts: { unanswered: number; wrong: number; correct: number };
  questions: { body: QuestionBody; progress: QuestionProgress }[];
  // プール全体の、細かい分野ごと・難易度ごとの問題の数（2026-12-01。チェックの枠の横に出す。分類の数だけ）
  pool: PoolCounts;
};

/** 1問ずつモードの問題を受け取る（正解・解説は含まない） */
export async function fetchSingleQuestions(filter: SingleFilter): Promise<SingleQuestions> {
  const res = await client.queries.getQuestions(filter, { authMode: "userPool" });
  return unwrap<SingleQuestions>(res);
}

/** Lambda getRetryQuestions の返り値 */
export type RetryQuestions = { total: number; questions: QuestionBody[] };

/** 解き直しの問題（まちがえたまま克服していない問題）を受け取る */
export async function fetchRetryQuestions(): Promise<RetryQuestions> {
  const res = await client.queries.getRetryQuestions({ authMode: "userPool" });
  return unwrap<RetryQuestions>(res);
}

/** Lambda submitSingle の返り値（採点のあとにだけ、正解・解説が届く） */
export type SingleResult = {
  questionId: string;
  correct: boolean;
  chosen: Choice;
  answer: Choice;
  key: QuestionKey;
  overcame: boolean; // この正解で「克服済み」になった記録があったか
};

/** 1問ずつモード・解き直しの採点 */
export async function submitSingleAnswer(questionId: string, chosen: Choice): Promise<SingleResult> {
  const res = await client.mutations.submitSingle({ questionId, chosen }, { authMode: "userPool" });
  return unwrap<SingleResult>(res);
}

// ---------------------------------------------------------------
// 今日のおすすめ問題（M11）
// ---------------------------------------------------------------

/** 今日のおすすめ問題の本文を受け取る（ゲストも呼べる。正解・解説は含まない） */
export async function fetchDailyQuestion(): Promise<DailyQuestionResponse> {
  const res = await client.queries.getDailyQuestion({ authMode: await currentAuthMode() });
  return unwrap<DailyQuestionResponse>(res);
}

/**
 * 今日のおすすめ問題を採点する。
 * ログインしている人は submitSingle（1問ずつモードと同じ。記録・連続学習日数・克服済みが残る）、
 * ゲストは submitDailyQuestion（記録は残らない。サーバーが「今日の問題か」を確かめる）で採点する。
 */
export async function submitDailyAnswer(questionId: string, chosen: Choice): Promise<SingleResult> {
  if (await isSignedIn()) return submitSingleAnswer(questionId, chosen);
  const res = await client.mutations.submitDailyQuestion({ questionId, chosen }, { authMode: "identityPool" });
  return unwrap<SingleResult>(res);
}

// ---------------------------------------------------------------
// マイページ（M9）
// ---------------------------------------------------------------

/**
 * 過去の受験の見直し（解答・正解・解説）。本人の受験だけ。見せられないとき（見つからないなど）は、Lambda のメッセージで例外になる。
 *
 * @param attemptId 受験ID
 */
export async function fetchReview(attemptId: string): Promise<ReviewResponse> {
  const res = await client.queries.getReview({ attemptId }, { authMode: "userPool" });
  return unwrap<ReviewResponse>(res);
}

/** マイページの成績（受験の履歴・得点の推移・苦手分野・間違えた問題） */
export async function fetchMyStats(): Promise<MyStats> {
  const res = await client.queries.getMyStats({ authMode: "userPool" });
  return unwrap<MyStats>(res);
}

/**
 * 本人の設定（受験日・文字の大きさ）を読む。まだ設定していない項目は null。
 * UserSettings は「本人だけが読める」認可ルールで、id は本人の sub です。
 */
export async function fetchMySettings(): Promise<MySettings> {
  const session = await fetchAuthSession();
  const sub = session.tokens?.idToken?.payload.sub;
  if (!sub) return { examDate: null, fontScale: null };
  const res = await client.models.UserSettings.get({ id: sub }, { authMode: "userPool" });
  return { examDate: res.data?.examDate ?? null, fontScale: res.data?.fontScale ?? null };
}

/**
 * 本人の連続学習日数を読む（M11）。
 * UserStats の認可ルールは「本人だけ読める」（amplify/data/resource.ts）なので、
 * 画面から直接読んでも、ほかの人の記録は読めません。書くのは解答を保存する Lambda だけです。
 *
 * @returns 保存されている値。まだ1問も解いていなければ null
 */
export async function fetchMyStreak(): Promise<StreakState | null> {
  const session = await fetchAuthSession();
  const sub = session.tokens?.idToken?.payload.sub;
  if (!sub) return null;
  const res = await client.models.UserStats.get({ id: sub }, { authMode: "userPool" });
  const d = res.data;
  // UserStats はあっても（誤り報告だけした人など）、まだ解いたことがなければ lastStudyDate がない
  if (!d?.lastStudyDate) return null;
  return {
    currentStreak: d.currentStreak ?? 0,
    longestStreak: d.longestStreak ?? 0,
    lastStudyDate: d.lastStudyDate,
  };
}

/**
 * 受験日を保存する（サーバーの updateMySettings が、本人の分だけを書く）。
 *
 * @param examDate "YYYY-MM-DD"。null なら受験日を消す
 * @returns 保存したあとの設定
 */
export async function saveExamDate(examDate: string | null): Promise<MySettings> {
  const res = await client.mutations.updateMySettings({ examDate }, { authMode: "userPool" });
  return unwrap<MySettings>(res);
}

/**
 * 問題文の文字の大きさを保存する（ログイン中の人だけ。M5）。
 * fontScale だけを送り、examDate は送らない（省略した項目は、サーバーが今の値のまま残す）。
 *
 * @param scale 文字の大きさ（%。80〜150 の10刻み）。null なら消す
 * @returns 保存したあとの設定（受験日の今の値も入っている）
 */
export async function saveFontScaleSetting(scale: number | null): Promise<MySettings> {
  const res = await client.mutations.updateFontScale({ fontScale: scale }, { authMode: "userPool" });
  return unwrap<MySettings>(res);
}

// ---------------------------------------------------------------
// 学習日記（M15。docs/spec/03-features.md 11章）
// ---------------------------------------------------------------
/*
  日記はログインした人の本人の分だけを扱います。だれの日記かは Lambda がログイン情報（sub）だけで決めるので、
  ここから userId は送りません（送れる形にすると、他人の ID を送る悪用ができてしまうため）。
  入力の検査（時間・気分・メモの範囲）は、呼ぶ前に画面で shared/study-diary.ts の parseDiaryInput を通しますが、
  サーバー（saveStudyDiary）でも同じ関数で必ず確かめます。
*/

/**
 * 本人の学習日記の1か月分と、その月の日ごとの「解いた問題の数・正解の数」を読む。
 *
 * @param month "YYYY-MM"（今月から、365日前を含む月まで。範囲の外ならサーバーがエラーにする）
 * @returns { month, entries（書いた日の日記）, daily（問題を解いた日ごとの数） }
 */
export async function fetchStudyDiary(month: string): Promise<StudyDiaryMonth> {
  const res = await client.queries.getMyStudyDiary({ month }, { authMode: "userPool" });
  return unwrap<StudyDiaryMonth>(res);
}

/** saveStudyDiary に渡す値。時間・気分・メモは、空でもいつも全部送る（その日の日記を丸ごと置き換えるため） */
export type StudyDiaryInput = {
  /** 日本の日付 "YYYY-MM-DD" */
  date: string;
  /** 勉強した時間（分。0〜1440 の整数）。空なら null */
  minutes: number | null;
  /** 気分 "good" | "normal" | "hard"。空なら null */
  mood: string | null;
  /** メモ（1000文字まで）。空なら null */
  memo: string | null;
};

/**
 * 本人のその日の日記を保存する。時間・気分・メモが全部空なら、その日の日記を消す。
 * unwrap を使わないのは、消したときにサーバーが null を返す（エラーではない）ためです。
 *
 * 失敗したときの例外のメッセージは、画面の「保存できませんでした。」のあとにそのまま続けられる文にします。
 * 失敗の理由で、伝える文を2つに分けます。
 *   - サーバー（Lambda）が日本語の理由を返したとき（例：「日記を書けるのは、365日前までです」）… その文をそのまま。
 *     日付が変わって書けない日になったときなどに、「通信」のせいだと勘ちがいさせないため
 *   - それ以外（通信が切れた・返事が来ない・AppSync の英語のエラー "Network error" "Unauthorized" など）
 *     … 「通信の状態を確かめて、もう一度お試しください。」。
 *     Amplify の client は、通信のエラーを例外にせず、英語の文の errors にして返すことがあるので、
 *     「日本語かどうか」で分けます（deleteMyAccount と同じ考え方。英語の文は画面に出しても伝わらないため）
 *
 * @param input 保存する値（parseDiaryInput で確かめたもの）
 * @returns 保存したあとの日記。消したときは null
 * @throws 上の2つのどちらかの文をメッセージに持つ Error
 */
export async function saveStudyDiary(input: StudyDiaryInput): Promise<DiaryEntry | null> {
  const networkMessage = "通信の状態を確かめて、もう一度お試しください。";
  let res: Awaited<ReturnType<typeof client.mutations.saveStudyDiary>>;
  try {
    res = await client.mutations.saveStudyDiary(
      { date: input.date, minutes: input.minutes, mood: input.mood, memo: input.memo },
      { authMode: "userPool" },
    );
  } catch {
    // 返事が来ないまま例外になったとき（通信のエラーなど）
    throw new Error(networkMessage);
  }
  if (res.errors && res.errors.length > 0) {
    const message = res.errors[0].message;
    // 日本語の文字（ひらがな・カタカナ・漢字）を含むなら、Lambda が付けた日本語の理由
    const isJapanese = /[\u3040-\u30ff\u4e00-\u9fff]/.test(message);
    throw new Error(isJapanese ? `${message.replace(/。$/, "")}。` : networkMessage);
  }
  if (res.data === null || res.data === undefined) return null;
  return parseJson<DiaryEntry>(res.data);
}

// ---------------------------------------------------------------
// 退会（M6）
// ---------------------------------------------------------------

/**
 * 退会する（本人のアカウントと、本人のデータをすべて消す）。ログインユーザーのみ。
 *
 * 実際に消すのはサーバー（Lambda deleteAccount）です。次の順に進みます（docs/spec/05-operations.md 5章）。
 *   1) 本人の受験の記録・設定などを、データベースから消す
 *   2) 最後に、Cognito（ログインのしくみ）のユーザーを消す
 * 「だれのデータを消すか」は、引数で受け取らず、サーバーがログイン情報（userPool のトークン）から決めます。
 * 引数で ID を受け取ると、他人の ID を送って、その人のデータを消す悪用ができてしまうためです。
 *
 * 途中で失敗したときは、例外になります。そのメッセージは、画面にそのまま出せる「1つの文」です
 * （何が起きたかと、もう一度押すとどうなるかを、この文だけで伝える。画面側では文を足さない）。
 * サーバーは「もう一度実行すれば、残りが消える」作りなので、画面ではもう一度試せるようにします。
 */
export async function deleteMyAccount(): Promise<void> {
  /*
    Lambda 以外で失敗したとき（通信が切れた、ログインの期限が切れた、など）に出す文。
    この場合はサーバーで何が消えたか分からないので、Lambda の文と同じく「もう一度押せば続きから進む」ことを伝えます。
  */
  const fallback =
    "退会の処理を最後まで終えられませんでした。時間をおいて、もう一度「退会する」を押すと、続きから進みます。";

  let message: string;
  try {
    const res = await client.mutations.deleteAccount({ authMode: "userPool" });
    if (!res.errors || res.errors.length === 0) return; // 成功
    message = res.errors[0].message;
  } catch {
    // 通信のエラーなど、サーバーから返事が来なかったとき
    throw new Error(fallback);
  }

  /*
    Lambda（deleteAccount）が失敗したときは、画面向けのやさしい日本語の文を1つだけ返す作りです。それをそのまま出します。
    ただし AppSync（Lambda の手前の受付）が返すエラー（"Unauthorized" や、時間切れの "Lambda:Unhandled" など）は
    英語なので、日本語の文字（ひらがな・カタカナ・漢字）を含まないものは、上の fallback に置き換えます。
    英語の文を出したり、日本語の文に括弧で添えたりすると、同じことを二度言うことになり、かえって分かりにくいためです
    （元の英語の文は、サーバーのログ（CloudWatch）で確かめられます）。
  */
  const isJapanese = /[\u3040-\u30ff\u4e00-\u9fff]/.test(message);
  throw new Error(isJapanese ? message : fallback);
}

// ---------------------------------------------------------------
// 誤り報告と評価（M10）
// ---------------------------------------------------------------

/**
 * 問題の誤りを報告する（ログインユーザーのみ）。
 * ログインしているか・回数の制限（1分に1件、1日10件）・文字数は、サーバー（Lambda createReport）が確かめます。
 * 断られたときは、Lambda のメッセージ（画面にそのまま出せる文）で例外になります。
 *
 * @param questionId 問題ID
 * @param category 報告の種類（shared/feedback.ts の REPORT_CATEGORIES）
 * @param comment コメント（500文字まで。空でもよい。「その他」のときは必要）
 */
export async function sendReport(questionId: string, category: ReportCategory, comment: string): Promise<void> {
  const res = await client.mutations.createReport({ questionId, category, comment }, { authMode: "userPool" });
  unwrap<{ id: string }>(res);
}

/**
 * 問題を評価する（星1〜5。ログインユーザーのみ）。同じ問題の2回目は上書きになります。
 *
 * @param questionId 問題ID
 * @param score 星の数（1〜5）
 */
export async function sendRating(questionId: string, score: number): Promise<void> {
  const res = await client.mutations.rateQuestion({ questionId, score }, { authMode: "userPool" });
  unwrap<{ score: number }>(res);
}

/**
 * 本人がつけた評価を、問題ID → 星の数 の形で読む（前につけた星を表示するため）。
 * Rating は「本人だけが読める」認可ルールです。userId の索引（GSI）で、本人の分だけを検索します
 * （listRatingByUserId は、data/resource.ts の secondaryIndexes から Amplify が自動で作った API）。
 */
export async function fetchMyRatings(): Promise<Record<string, number>> {
  const session = await fetchAuthSession();
  const sub = session.tokens?.idToken?.payload.sub;
  if (typeof sub !== "string") return {};
  const scores: Record<string, number> = {};
  let nextToken: string | null | undefined;
  do {
    const res = await client.models.Rating.listRatingByUserId({ userId: sub }, { authMode: "userPool", nextToken });
    for (const r of res.data) scores[r.questionId] = r.score;
    nextToken = res.nextToken;
  } while (nextToken);
  return scores;
}

// ---------------------------------------------------------------
// 管理画面（M10。admin グループの人だけが使える）
// ---------------------------------------------------------------

/**
 * 今ログインしている人が admin グループに入っているか（画面の出し分けのためだけ）。
 * ID トークンの "cognito:groups" に、入っているグループの名前が入っています。
 * 本当に読める・変えられるかは、AppSync の認可ルール（allow.group("admin")）が決めるので、
 * ここを書き換えられても、管理者でない人が報告を読んだり変えたりすることはできません。
 */
export async function isAdmin(): Promise<boolean> {
  try {
    const session = await fetchAuthSession();
    const groups = session.tokens?.idToken?.payload["cognito:groups"];
    return Array.isArray(groups) && groups.includes("admin");
  } catch {
    return false;
  }
}

/** すべての誤り報告を読む（admin のみ。続きがあるあいだ、くり返し読む） */
export async function fetchAllReports(): Promise<ReportRow[]> {
  const rows: ReportRow[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await client.models.Report.list({ authMode: "userPool", nextToken, limit: 1000 });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    for (const r of res.data) {
      rows.push({
        id: r.id,
        questionId: r.questionId,
        category: (r.category ?? "other") as ReportCategory,
        comment: r.comment ?? "",
        status: (r.status ?? "open") as ReportStatus,
        createdAt: r.createdAt,
      });
    }
    nextToken = res.nextToken;
  } while (nextToken);
  return rows;
}

/**
 * 誤り報告の状態を変える（admin のみ。AppSync の認可ルールで、admin 以外は断られる）。
 *
 * @param id 報告ID
 * @param status 新しい状態
 */
export async function updateReportStatus(id: string, status: ReportStatus): Promise<void> {
  const res = await client.models.Report.update({ id, status }, { authMode: "userPool" });
  if (res.errors?.length) throw new Error(res.errors[0].message);
}

/** すべての評価を読む（admin のみ。問題ごとの平均を出すため） */
export async function fetchAllRatings(): Promise<{ questionId: string; score: number }[]> {
  const rows: { questionId: string; score: number }[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await client.models.Rating.list({ authMode: "userPool", nextToken, limit: 1000 });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    for (const r of res.data) rows.push({ questionId: r.questionId, score: r.score });
    nextToken = res.nextToken;
  } while (nextToken);
  return rows;
}
