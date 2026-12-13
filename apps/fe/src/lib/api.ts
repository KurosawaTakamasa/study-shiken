/*
  ================================================================
  画面から呼ぶ API の操作をまとめたもの
  ================================================================
  API の Worker（apps/api。Cloudflare の上で動く）の getSet・startSession などを、画面から呼ぶための関数です。
  ブラウザ側の部品（"use client"）からだけ使います。

  ■ 呼び方（Cloudflare 移行の CF-6）
    どの操作も、共通の部品 callApi（packages/ui/src/api/client.ts）で、このサイトの /api/v1/<操作の名前> に POST します。
    画面の Worker（src/app/api/[...path]/route.ts）が、それを API の Worker へ取り次ぎます。
    以前は Amplify の client.queries.〇〇・client.mutations.〇〇 と、モデル（client.models.〇〇）の直接の読み書きを
    使っていました。操作の名前は以前の AppSync と同じにしてあり、モデルを直接読んでいた所は、
    同じ形を返す新しい操作（getUserSession・listMyAttempts など）に置きかえました。
    関数の名前と返す形は以前のままなので、呼ぶ側の画面は変えずに済みます。

  ■ だれとして呼ぶか
    ログインの印（cookie）は、同じサイトへの通信なので、ブラウザが自動で付けます。
    以前のように「ログインしているなら userPool、ゲストなら identityPool」と呼び分ける必要はありません。
    だれが呼んだか・使ってよいかは、API が毎回 cookie から確かめます（CLAUDE.md のルール2）。
    ほかの人の記録を指定する引数（userId など）は、どの操作にもありません（他人の ID を送る悪用を防ぐため）。

  ■ エラー
    API が断ったときは、callApi が ApiCallError（status ＝ 状態番号、message ＝ 画面に出してよい日本語の文）を投げます。
    画面は以前と同じく message をそのまま出します。状態番号は、401＝ログインが必要（ログインが切れた）、
    403＝使えない（ゲストが解けない回など）、404＝見つからない、409＝提出済みなど、です。

  ■ JSON の値
    以前の AppSync では、解答（answers）などの JSON の項目を文字列にして送り、文字列で届くこともありました。
    新しい API は JSON の値のまま受け取り・返すので、文字列にしたり、文字列から直したりする処理は要りません。
*/

import { ApiCallError, callApi } from "@study-shiken/ui/api/client";
import type { SessionUser } from "@study-shiken/ui/api/auth-client";

import { getAuthStatusSnapshot, getCurrentSessionUser, subscribeAuthStatus } from "@/lib/use-auth-status";

import type { InProgressItem } from "../../shared/in-progress";
import type { SingleOrder } from "../../shared/single-mode";
import type { DailyQuestionResponse } from "../../shared/daily-question";
import type { ReportCategory, ReportRow, ReportStatus } from "../../shared/feedback";
import type { ShareCardContent } from "../../shared/share-card";
import type { PoolCounts, QuestionProgress } from "../../shared/single-mode";
import type { StreakState } from "../../shared/streak";
import { dailyForExam, type DiaryEntry, type StudyDiaryMonth } from "../../shared/study-diary";
import type { MySettings, MyStats, ReviewResponse } from "../../shared/types/mypage";
import type {
  Choice,
  Difficulty,
  QuestionBody,
  QuestionKey,
  SubCategory,
} from "../../shared/types/question";
import type { AttemptResult, ExamSetForClient, GuestResult } from "@/types/exam";

/**
 * 今ログインしている人（ゲストなら null）を、ログイン状態のしくみ（use-auth-status.ts）から受け取る。
 *
 * ■ 毎回ログインのしくみに問い合わせない理由
 *   ログインしているかは、ログインのしくみ（/api/auth/get-session）に聞けば分かります。
 *   ただ、解答画面の読み込み・今日の問題の採点などのたびに聞くと、問い合わせがとても多くなり、
 *   API の「同じ送り元からの回数の制限」（1分に60回）に当たって、断られることがあります。
 *   ヘッダーなどが使っているログイン状態のしくみは、ページを開いたときに1回だけ聞き、
 *   ログイン・ログアウトのたびに聞き直して覚えているので、その答えを使います。
 *   まだ確かめている途中（"configuring"）なら、答えが出るまで待ちます。
 *
 * @returns ログインしている人（id・email・isAdmin）。ゲスト・確かめられなかったときは null
 */
async function sessionUser(): Promise<SessionUser | null> {
  if (getAuthStatusSnapshot() === "configuring") {
    /*
      new Promise ＝ 「あとで終わる処理」を自分で作る書き方。resolve を呼ぶと、await している所が先へ進む。
      subscribeAuthStatus で「状態が変わったら知らせて」と登録し、確かめ終わったら登録を取り消して進む。
      subscribeAuthStatus は、最初に呼ばれたときに確かめる処理も始める。
    */
    await new Promise<void>((resolve) => {
      const unsubscribe = subscribeAuthStatus(() => {
        if (getAuthStatusSnapshot() === "configuring") return;
        unsubscribe();
        resolve();
      });
    });
  }
  return getAuthStatusSnapshot() === "authenticated" ? getCurrentSessionUser() : null;
}

/**
 * 今ログインしているか（解答の保存先や採点の操作を選ぶため。画面の出し分けの補助で、本当の確かめは API が行う）。
 *
 * @returns ログインしていれば true
 */
export async function isSignedIn(): Promise<boolean> {
  return (await sessionUser()) !== null;
}

/**
 * ゲストに対して API が 401（ログインが必要）を返したら、決まった値を返す。それ以外のエラーはそのまま投げる。
 *
 * 以前の fetchMySettings などは、ログインしていなければ API を呼ばずに「まだ何もない」値を返していました。
 * 新しいしくみでは、だれのログインかを画面で調べずに API に任せるので、
 * 「ログインしていない」（401）だけを、以前と同じ「まだ何もない」値に直します。
 *
 * @param run API を呼ぶ処理
 * @param guestValue ログインしていなかったときに返す値
 * @returns API の結果か guestValue
 */
async function orIfGuest<T>(run: () => Promise<T>, guestValue: T): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof ApiCallError && e.status === 401) return guestValue;
    throw e;
  }
}

/** セットの問題本文を受け取る（正解・解説は含まない） */
export async function fetchSet(setId: string): Promise<ExamSetForClient> {
  return callApi<ExamSetForClient>("getSet", { setId });
}

/** ゲストの採点（ゲストが解ける回のみ。どの回が解けるかは API が決める） */
export async function submitGuest(setId: string, answers: (Choice | null)[], durationSec: number): Promise<GuestResult> {
  return callApi<GuestResult>("submitGuestAttempt", { setId, answers, durationSec });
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
  return callApi<CreatedShareCard>("createShareCard", source);
}

/** startSession の返り値（API はほかの項目も返すが、画面が使うのはこれだけ） */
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
  return callApi<StartedSession>("startSession", { setId, minutes });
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
 * API は、ログインの印の本人のセッションだけを探すので、他人のセッションIDを指定しても読めません
 * （そのときも「ない」と同じ null が返る）。
 */
export async function getUserSession(sessionId: string): Promise<ServerSession | null> {
  return callApi<ServerSession | null>("getUserSession", { sessionId });
}

/** このセットで解答中の、本人のセッションを探す（開始画面の「続きから再開」に使う）。なければ null */
export async function findInProgressSession(setId: string): Promise<{ id: string } | null> {
  return callApi<{ id: string } | null>("findInProgressSession", { setId });
}

/**
 * 本人の「解いている途中の回」の一覧を読む（2026-12-06。ホームの「続きから」とマイページの「解いている途中」）。
 * 返るのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません（API の listInProgressSessions）。
 *
 * @returns 途中の回（最後に触った日時の新しい順）。なければ空の配列
 */
export async function listInProgressSessions(): Promise<InProgressItem[]> {
  return (await callApi<InProgressItem[] | null>("listInProgressSessions")) ?? [];
}

/** 途中保存 */
export async function saveUserSession(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
  current: number,
): Promise<void> {
  await callApi("saveSession", { sessionId, answers, flags, current });
}

/** 提出して採点を受ける */
export async function submitUserAttempt(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
): Promise<AttemptResult> {
  return callApi<AttemptResult>("submitAttempt", { sessionId, answers, flags });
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
 * API は、ログインの印の本人の記録だけを返すので、ほかの人の記録は返りません。
 */
export async function listMyAttempts(): Promise<MyAttempt[]> {
  return callApi<MyAttempt[]>("listMyAttempts");
}

// ---------------------------------------------------------------
// 1問ずつモード・間違えた問題の解き直し（M3。ログインユーザーのみ）
// ---------------------------------------------------------------

/**
 * 1問ずつモードの絞り込みの条件（null は「すべて」）と、出し方（2026-11-29。shared/single-mode.ts の SINGLE_ORDERS）。
 *
 * 2026-12-01 の UI の見直しで、細かい分野・難易度を「いくつでも」選べるようにしたので、条件は一覧（配列）で送ります。
 * 空の一覧（何も選んでいない）は、API が断ります。画面でも、何も選んでいないときは開始できないようにしています。
 */
export type SingleFilter = {
  subCategories: SubCategory[] | null;
  difficulties: Difficulty[] | null;
  order: SingleOrder;
  // 未解答の問題をランダムにするか（2026-12-06。省略は順番どおり。おすすめ順・未解答だけのときだけ効く。API でも確かめる）
  shuffle?: boolean;
};

/** getQuestions の返り値 */
export type SingleQuestions = {
  total: number;
  counts: { unanswered: number; wrong: number; correct: number };
  questions: { body: QuestionBody; progress: QuestionProgress }[];
  // プール全体の、細かい分野ごと・難易度ごとの問題の数（2026-12-01。チェックの枠の横に出す。分類の数だけ）
  pool: PoolCounts;
};

/** 1問ずつモードの問題を受け取る（正解・解説は含まない） */
export async function fetchSingleQuestions(filter: SingleFilter): Promise<SingleQuestions> {
  return callApi<SingleQuestions>("getQuestions", filter);
}

/** getRetryQuestions の返り値 */
export type RetryQuestions = { total: number; questions: QuestionBody[] };

/** 解き直しの問題（まちがえたまま克服していない問題）を受け取る */
export async function fetchRetryQuestions(): Promise<RetryQuestions> {
  return callApi<RetryQuestions>("getRetryQuestions");
}

/** submitSingle の返り値（採点のあとにだけ、正解・解説が届く） */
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
  return callApi<SingleResult>("submitSingle", { questionId, chosen });
}

// ---------------------------------------------------------------
// 今日のおすすめ問題（M11）
// ---------------------------------------------------------------

/** 今日のおすすめ問題の本文を受け取る（ゲストも呼べる。正解・解説は含まない） */
export async function fetchDailyQuestion(): Promise<DailyQuestionResponse> {
  return callApi<DailyQuestionResponse>("getDailyQuestion");
}

/**
 * 今日のおすすめ問題を採点する。
 * ログインしている人は submitSingle（1問ずつモードと同じ。記録・連続学習日数・克服済みが残る）、
 * ゲストは submitDailyQuestion（記録は残らない。サーバーが「今日の問題か」を確かめる）で採点する。
 */
export async function submitDailyAnswer(questionId: string, chosen: Choice): Promise<SingleResult> {
  if (await isSignedIn()) return submitSingleAnswer(questionId, chosen);
  return callApi<SingleResult>("submitDailyQuestion", { questionId, chosen });
}

// ---------------------------------------------------------------
// マイページ（M9）
// ---------------------------------------------------------------

/**
 * 過去の受験の見直し（解答・正解・解説）。本人の受験だけ。見せられないとき（見つからないなど）は、API の文言で例外になる。
 *
 * @param attemptId 受験ID
 */
export async function fetchReview(attemptId: string): Promise<ReviewResponse> {
  return callApi<ReviewResponse>("getReview", { attemptId });
}

/** マイページの成績（受験の履歴・得点の推移・苦手分野・間違えた問題） */
export async function fetchMyStats(): Promise<MyStats> {
  return callApi<MyStats>("getMyStats");
}

/**
 * 本人の設定（受験日・文字の大きさ）を読む。まだ設定していない項目は null。
 * だれの設定かは、API がログインの印で決めます。ログインしていなければ、両方 null を返します（以前と同じ）。
 */
export async function fetchMySettings(): Promise<MySettings> {
  return orIfGuest(() => callApi<MySettings>("getMySettings"), { examDate: null, fontScale: null });
}

/**
 * 本人の連続学習日数を読む（M11）。
 * だれの記録かは、API がログインの印で決めます（画面から ID は送らない）。書くのは解答を保存する操作だけです。
 *
 * @returns 保存されている値。まだ1問も解いていない・ログインしていなければ null
 */
export async function fetchMyStreak(): Promise<StreakState | null> {
  return orIfGuest(() => callApi<StreakState | null>("getMyStreak"), null);
}

/**
 * 受験日を保存する（サーバーの updateMySettings が、本人の分だけを書く）。
 *
 * @param examDate "YYYY-MM-DD"。null なら受験日を消す
 * @returns 保存したあとの設定
 */
export async function saveExamDate(examDate: string | null): Promise<MySettings> {
  return callApi<MySettings>("updateMySettings", { examDate });
}

/**
 * 問題文の文字の大きさを保存する（ログイン中の人だけ。M5）。
 * fontScale だけを送り、examDate は送らない（省略した項目は、サーバーが今の値のまま残す）。
 *
 * @param scale 文字の大きさ（%。80〜150 の10刻み）。null なら消す
 * @returns 保存したあとの設定（受験日の今の値も入っている）
 */
export async function saveFontScaleSetting(scale: number | null): Promise<MySettings> {
  return callApi<MySettings>("updateFontScale", { fontScale: scale });
}

// ---------------------------------------------------------------
// 学習日記（M15。docs/spec/03-features.md 11章）
// ---------------------------------------------------------------
/*
  日記はログインした人の本人の分だけを扱います。だれの日記かは API がログインの印だけで決めるので、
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
  const r = await callApi<StudyDiaryMonth>("getMyStudyDiary", { month });
  /*
    API は全部の試験の数を返す（入口のマイページで、試験ごとの内わけを出すため。2026-12-14）。
    基本情報のサイトの日記では、基本情報の数だけを出す（開発者の依頼「解いた数は試験ごとに」）。
  */
  return { ...r, daily: dailyForExam(r.daily, "fe") };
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
 * サーバーの不具合（状態番号 500 番台）や通信の失敗（状態番号 0）か。
 * このときの文言は「サーバーで問題が起きました」「通信できませんでした」のような決まった文で、
 * 画面ごとに用意した、より具体的な案内の文に置きかえたいので、見分けます。
 *
 * @param e 受け取ったエラー
 */
function isServerOrNetworkError(e: unknown): boolean {
  return !(e instanceof ApiCallError) || e.status === 0 || e.status >= 500;
}

/**
 * 本人のその日の日記を保存する。時間・気分・メモが全部空なら、その日の日記を消す（そのときサーバーは null を返す）。
 *
 * 失敗したときの例外のメッセージは、画面の「保存できませんでした。」のあとにそのまま続けられる文にします。
 * 失敗の理由で、伝える文を2つに分けます。
 *   - API が理由を返して断ったとき（状態番号 400 番台。例：「日記を書けるのは、365日前までです」）… その文をそのまま。
 *     日付が変わって書けない日になったときなどに、「通信」のせいだと勘ちがいさせないため
 *   - それ以外（通信が切れた・サーバーの不具合）… 「通信の状態を確かめて、もう一度お試しください。」
 *
 * @param input 保存する値（parseDiaryInput で確かめたもの）
 * @returns 保存したあとの日記。消したときは null
 * @throws 上の2つのどちらかの文をメッセージに持つ Error
 */
export async function saveStudyDiary(input: StudyDiaryInput): Promise<DiaryEntry | null> {
  const networkMessage = "通信の状態を確かめて、もう一度お試しください。";
  try {
    return await callApi<DiaryEntry | null>("saveStudyDiary", {
      date: input.date,
      minutes: input.minutes,
      mood: input.mood,
      memo: input.memo,
    });
  } catch (e) {
    if (isServerOrNetworkError(e)) throw new Error(networkMessage);
    // 文の終わりの「。」を1つにそろえる（API の文に「。」があってもなくても、同じ見た目にする）
    throw new Error(`${(e as Error).message.replace(/。$/, "")}。`);
  }
}

// ---------------------------------------------------------------
// 退会（M6）
// ---------------------------------------------------------------

/**
 * 退会する（本人のアカウントと、本人のデータをすべて消す）。ログインユーザーのみ。
 *
 * 実際に消すのはサーバー（API の deleteAccount）です（docs/spec/05-operations.md 5章）。
 * 本人の記録と、ログインのしくみの利用者を、1回のまとまり（D1 の batch）で消します。
 * どれかが失敗したら全部が取り消されるので、途中まで消えた状態にはなりません。もう一度押せば、はじめからやり直せます。
 * 「だれのデータを消すか」は、引数で受け取らず、サーバーがログインの印から決めます。
 * 引数で ID を受け取ると、他人の ID を送って、その人のデータを消す悪用ができてしまうためです。
 *
 * 失敗したときは、例外になります。そのメッセージは、画面にそのまま出せる「1つの文」です
 * （何が起きたかと、もう一度押すとどうなるかを、この文だけで伝える。画面側では文を足さない）。
 */
export async function deleteMyAccount(): Promise<void> {
  /*
    通信が切れた・サーバーの不具合などで失敗したときに出す文。
    「もう一度押せばよい」ことを伝えます。
  */
  const fallback =
    "退会の処理を終えられませんでした。時間をおいて、もう一度「退会する」を押すと、はじめからやり直せます。";
  try {
    await callApi("deleteAccount");
  } catch (e) {
    /*
      API が理由を返して断ったとき（ログインが切れた 401 など）は、その日本語の文をそのまま出します。
      それ以外は上の fallback にします（「サーバーで問題が起きました」より、次にどうすればよいかが分かる文のため）。
    */
    throw new Error(isServerOrNetworkError(e) ? fallback : (e as Error).message);
  }
}

// ---------------------------------------------------------------
// 誤り報告と評価（M10）
// ---------------------------------------------------------------

/**
 * 問題の誤りを報告する（ログインユーザーのみ）。
 * ログインしているか・回数の制限（1分に1件、1日10件）・文字数は、サーバー（createReport）が確かめます。
 * 断られたときは、API の文言（画面にそのまま出せる文）で例外になります。
 *
 * @param questionId 問題ID
 * @param category 報告の種類（shared/feedback.ts の REPORT_CATEGORIES）
 * @param comment コメント（500文字まで。空でもよい。「その他」のときは必要）
 */
export async function sendReport(questionId: string, category: ReportCategory, comment: string): Promise<void> {
  await callApi<{ id: string }>("createReport", { questionId, category, comment });
}

/**
 * 問題を評価する（星1〜5。ログインユーザーのみ）。同じ問題の2回目は上書きになります。
 *
 * @param questionId 問題ID
 * @param score 星の数（1〜5）
 */
export async function sendRating(questionId: string, score: number): Promise<void> {
  await callApi<{ score: number }>("rateQuestion", { questionId, score });
}

/**
 * 本人がつけた評価を、問題ID → 星の数 の形で読む（前につけた星を表示するため）。
 * API は、ログインの印の本人の評価だけを返します。ログインしていなければ {} を返します（以前と同じ）。
 */
export async function fetchMyRatings(): Promise<Record<string, number>> {
  return orIfGuest(() => callApi<Record<string, number>>("listMyRatings"), {});
}

// ---------------------------------------------------------------
// 管理画面（M10。管理者だけが使える）
// ---------------------------------------------------------------

/**
 * 今ログインしている人が管理者か（画面の出し分けのためだけ）。
 * ログインのしくみが返す利用者の情報（role が "admin"。use-auth-status.ts が覚えているもの）で決めます。
 * 本当に読める・変えられるかは、API の操作（listReports など）が毎回確かめるので、
 * ここを書き換えられても、管理者でない人が報告を読んだり変えたりすることはできません。
 */
export async function isAdmin(): Promise<boolean> {
  return (await sessionUser())?.isAdmin ?? false;
}

/** すべての誤り報告を読む（管理者のみ。新しい順） */
export async function fetchAllReports(): Promise<ReportRow[]> {
  return callApi<ReportRow[]>("listReports");
}

/**
 * 誤り報告の状態を変える（管理者のみ。管理者でなければ API が断る）。
 *
 * @param id 報告ID
 * @param status 新しい状態
 */
export async function updateReportStatus(id: string, status: ReportStatus): Promise<void> {
  await callApi("updateReportStatus", { id, status });
}

/** すべての評価を読む（管理者のみ。問題ごとの平均を出すため） */
export async function fetchAllRatings(): Promise<{ questionId: string; score: number }[]> {
  return callApi<{ questionId: string; score: number }[]>("listRatings");
}
