/*
  ================================================================
  データモデルと認可ルール ── Amplify Data（AppSync ＋ DynamoDB）
  ================================================================
  docs/spec/02-data-model.md の2章のとおりに作ります。

  ■ 用語
    モデル（a.model）    … DynamoDB のテーブル1つ分。項目（フィールド）の型を決める
    AppSync              … 画面から呼ぶ API（GraphQL という形式）を用意する AWS のサービス
    認可ルール（authorization） … 「だれが、どの操作（読む・作る・変える・消す）をしてよいか」の決まり
    カスタム操作（a.query / a.mutation） … 決まった読み書き以外の処理を、Lambda で作る API

  ■ 本人のデータ（全モデル共通の決まり）
    本人のデータには userId（Cognito の sub ＝ 利用者ごとに決まる ID）を入れ、
    allow.ownerDefinedIn("userId").identityClaim("sub") で「userId が自分の sub と同じものだけ読める」にします。
    Amplify 標準の owner 項目は "<sub>::<ユーザー名>" という形で保存されるため、Lambda が sub だけを書くと
    本人が読めなくなります。userId に sub をそのまま入れる形にそろえて、Lambda も画面も同じ値を使います。

  ■ 「Lambda のみ」「投入スクリプトのみ」のモデル
    画面から書き込めないように、disableOperations で書き込みの API（mutations）を作りません。
    問題の本文（Question）と正解・解説（QuestionKey）は、読み込みの API も作りません
    （正解をブラウザに送らないため。CLAUDE.md の「絶対に守るルール」1）。
    Lambda には amplify/backend.ts で、必要なテーブルだけ読み書きの権限を付けます。

  ■ 認可ルールがないモデルは作れない
    Amplify では、どのモデルにも何かしら認可ルールが必要です。API の操作をすべて止めたモデルにも、
    形だけ「admin グループが読める」を付けています（操作そのものがないので、実際にはだれも読めません）。
*/

import { a, defineData, type ClientSchema } from "@aws-amplify/backend";

import { createReport } from "../functions/create-report/resource";
import { createShareCard } from "../functions/create-share-card/resource";
import { deleteAccount } from "../functions/delete-account/resource";
import { getDailyQuestion } from "../functions/get-daily-question/resource";
import { getMyStats } from "../functions/get-my-stats/resource";
import { getStudyDiary } from "../functions/get-study-diary/resource";
import { getQuestions } from "../functions/get-questions/resource";
import { getRetryQuestions } from "../functions/get-retry-questions/resource";
import { getReview } from "../functions/get-review/resource";
import { getSet } from "../functions/get-set/resource";
import { rateQuestion } from "../functions/rate-question/resource";
import { saveSession } from "../functions/save-session/resource";
import { saveStudyDiary } from "../functions/save-study-diary/resource";
import { startSession } from "../functions/start-session/resource";
import { submitAttempt } from "../functions/submit-attempt/resource";
import { submitDailyQuestion } from "../functions/submit-daily-question/resource";
import { submitGuestAttempt } from "../functions/submit-guest-attempt/resource";
import { submitSingle } from "../functions/submit-single/resource";
import { updateMySettings } from "../functions/update-my-settings/resource";
// AWS AI プラクティショナー（apps/aif）の Lambda（MX-7 後半。docs/spec/10-multi-exam.md 9-7）
import { getAifMyStats } from "../functions/aif-get-my-stats/resource";
import { saveAifSession } from "../functions/aif-save-session/resource";
import { startAifSession } from "../functions/aif-start-session/resource";
import { submitAifAttempt } from "../functions/aif-submit-attempt/resource";
import { getAifResume } from "../functions/aif-get-resume/resource";
import { getAifReview } from "../functions/aif-get-review/resource";
import { getAifSingle } from "../functions/aif-get-single/resource";
import { submitAifSingle } from "../functions/aif-submit-single/resource";
// AWS 認定（クラウドプラクティショナー・ソリューションアーキテクト アソシエイト）で共通の Lambda
// （AWS-7。2026-12-02。docs/spec/13-aws-clf-saa.md 4-3。引数の exam で試験を分ける）
import { getCertMyStats } from "../functions/cert-get-my-stats/resource";
import { getCertResume } from "../functions/cert-get-resume/resource";
import { getCertReview } from "../functions/cert-get-review/resource";
import { getCertSingle } from "../functions/cert-get-single/resource";
import { saveCertSession } from "../functions/cert-save-session/resource";
import { startCertSession } from "../functions/cert-start-session/resource";
import { submitCertAttempt } from "../functions/cert-submit-attempt/resource";
import { submitCertSingle } from "../functions/cert-submit-single/resource";
// 入口（study-shiken.com）のマイページの Lambda（2026-11-29。docs/spec/10-multi-exam.md 9-11）
import { getPortalOverview } from "../functions/portal-get-overview/resource";

/** API の操作をすべて止める（画面からは読むことも書くこともできない） */
const NO_CLIENT_ACCESS = ["queries", "mutations", "subscriptions"] as const;
/** 書き込みの API だけ止める（画面からは読むだけ。書くのは Lambda や投入スクリプト） */
const READ_ONLY = ["mutations"] as const;

const schema = a.schema({
  // -------------------------------------------------------------
  // 問題（投入スクリプトだけが書き、Lambda だけが読む）
  // -------------------------------------------------------------

  /** 問題の本文（QuestionBody）。blocks は JSON のまま入れる */
  Question: a
    .model({
      category: a.string().required(),
      subCategory: a.string().required(),
      difficulty: a.integer().required(),
      theme: a.string().required(),
      blocks: a.json().required(),
      optionCount: a.integer().required(),
      status: a.string().required(),
      source: a.string().required(),
    })
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  /** 正解・解説（QuestionKey）。採点する Lambda だけが読む */
  QuestionKey: a
    .model({
      answer: a.string().required(),
      aim: a.string().required(),
      expl: a.json().required(),
      choiceNotes: a.json().required(),
      traceTable: a.json(),
    })
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  /**
   * セット（1回分の問題の組）。一覧の表示に使うので、ゲストも読める。
   * 問題IDが見えても、正解・解説は採点のあとにしか返らないので問題ない（02-data-model.md 2-2）
   */
  ExamSet: a
    .model({
      mode: a.enum(["mock", "practice"]),
      number: a.integer().required(),
      title: a.string().required(),
      minutes: a.integer(), // 標準の試験時間（分）。練習は制限なしなので空
      questionIds: a.string().array().required(),
      isFree: a.boolean().required(),
    })
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.guest().to(["read"]), allow.authenticated().to(["read"])]),

  // -------------------------------------------------------------
  // 解答と結果（本人だけが読める。書くのは Lambda だけ）
  // -------------------------------------------------------------

  /**
   * 解答中のセッション。書き込みを Lambda だけにしているのは、本人が deadline（終了時刻）や
   * setId を書き換えて、時間を延ばしたり別のセットの正解を得たりできないようにするため
   */
  ExamSession: a
    .model({
      userId: a.string().required(),
      setId: a.string().required(),
      mode: a.enum(["mock", "practice"]),
      startedAt: a.datetime().required(),
      minutes: a.integer(), //   選んだ試験時間（分）。制限なしなら空
      deadline: a.datetime(), // 終了時刻。制限なしなら空
      answers: a.json().required(),
      flags: a.json().required(),
      current: a.integer(), //   今開いている問題の番号（再開したときに同じ問題を開くため）
      status: a.enum(["in_progress", "submitted"]),
    })
    // 退会（M6）で、本人のセッションをすべて探して消すための索引（GSI）。名前は examSessionsByUserId
    .secondaryIndexes((index) => [index("userId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /** 受験1回分の結果 */
  Attempt: a
    .model({
      userId: a.string().required(),
      setId: a.string().required(),
      mode: a.enum(["mock", "practice"]),
      correctCount: a.integer().required(),
      total: a.integer().required(),
      score: a.integer(),
      durationSec: a.integer().required(),
      byCategory: a.json().required(),
      late: a.boolean(), // 締め切りを過ぎて届き、保存済みの解答で採点したか（02-data-model.md 2-7）
      submittedAt: a.datetime().required(),
    })
    // マイページ（M9）で、本人の受験を新しい順に読むための索引（GSI）
    .secondaryIndexes((index) => [index("userId").sortKeys(["submittedAt"])])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /** 問題ごとの解答の記録（苦手分野・間違えた問題の復習に使う） */
  AnswerHistory: a
    .model({
      userId: a.string().required(),
      questionId: a.string().required(),
      attemptId: a.string(),
      mode: a.string().required(),
      chosen: a.string(),
      correct: a.boolean().required(),
      timeSec: a.integer(),
      answeredAt: a.datetime().required(),
      overcome: a.boolean(),
    })
    // GSI（グローバルセカンダリインデックス）＝ id 以外の項目で検索するための索引
    .secondaryIndexes((index) => [index("attemptId"), index("userId").sortKeys(["answeredAt"])])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  // -------------------------------------------------------------
  // 権利・設定・記録（1人1件。id は sub そのもの）
  // -------------------------------------------------------------

  /**
   * 有料の権利（M4）。2026-11-16 に有料プランをやめたので、今はどこからも書かない・使わない。
   * 定義を消すと、デプロイしたときに本番のテーブルが中身ごと消えるので、残しています
   * （また有料にするときにそのまま使える。退会のときは、残っている古い記録を消す）。
   * 有料プランがあったころのコードは、ブランチ paid-version にあります。
   */
  Entitlement: a
    .model({
      userId: a.string().required(),
      stripeCustomerId: a.string(),
      subscriptionId: a.string(),
      subscriptionStatus: a.string(),
      currentPeriodEnd: a.datetime(),
      cancelAtPeriodEnd: a.boolean(),
      passExpiresAt: a.datetime(),
    })
    .secondaryIndexes((index) => [index("stripeCustomerId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /**
   * 利用者の設定（受験日・文字の大きさ）。
   * 本人が examDate・fontScale を書き換えられるようにするのは M9（マイページ）で行う。
   * そのとき、userId を書き換えられないことをテストで確かめる。M2 では読むだけにしておく
   */
  UserSettings: a
    .model({
      userId: a.string().required(),
      examDate: a.date(),
      fontScale: a.integer(),
    })
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /** 連続学習日数など（M11） */
  UserStats: a
    .model({
      userId: a.string().required(),
      currentStreak: a.integer(),
      longestStreak: a.integer(),
      lastStudyDate: a.date(),
      /*
        誤り報告の連続投稿の制限（M10。shared/feedback.ts の decideReportLimit）に使う値。
        書くのは Lambda createReport だけ。利用者ごとに1件なので、表を新しく作らずにここに置いています
        （退会のときも、UserStats ごと消える）。
      */
      lastReportAt: a.datetime(), // 最後に報告した時刻
      reportDay: a.date(), //        reportCount を数えている日（日本の日付）
      reportCount: a.integer(), //   その日に送った報告の数
    })
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  // -------------------------------------------------------------
  // 学習日記（M15。docs/spec/03-features.md 11章。1人1日1件）
  // -------------------------------------------------------------

  /**
   * 学習日記。id は "<sub>#<日付>"（shared/study-diary.ts の diaryId）。1人1日1件で、同じ日はこの id に上書きする。
   * 本人は読むだけ。書く（作る・書き換える・消す）のは Lambda saveStudyDiary だけです。理由は2つあります。
   *   - 本人が直接作れる認可ルールにすると、悪意のある人が「ほかの人の sub」を入れた id
   *     （例："<他人のsub>#2026-11-21"）の日記を先に作れてしまい、その人がその日の日記を書けなくなるため
   *     （id はテーブルの中で1つしか作れない。UserSettings と同じ理由）
   *   - 時間（0〜1440分）・メモ（1000文字まで）などの範囲の検査を、必ずサーバーで通したいため
   * 「その日に解いた問題の数・正答率」はここに写さず、getStudyDiary が AnswerHistory から表示のたびに求めます
   * （日記を書いたあとに解いた分も反映され、数字が二重にならないため）。
   */
  StudyDiary: a
    .model({
      userId: a.string().required(),
      date: a.date().required(), // 日本の日付 "YYYY-MM-DD"
      minutes: a.integer(), //       勉強した時間（分。0〜1440）。空でもよい
      mood: a.enum(["good", "normal", "hard"]), // 気分・手ごたえ。空でもよい（shared/study-diary.ts の DIARY_MOODS）
      memo: a.string(), //           メモ（1000文字まで）。空でもよい
    })
    /*
      本人の1か月分を日付の範囲で読む（getStudyDiary）・退会で本人の分を探して消す（deleteAccount）ための索引（GSI）。
      名前は studyDiariesByUserIdAndDate（shared/account-deletion.ts の USER_ID_INDEX）
    */
    .secondaryIndexes((index) => [index("userId").sortKeys(["date"])])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  // -------------------------------------------------------------
  // 誤り報告と評価（M10。docs/spec/03-features.md 5章）
  // -------------------------------------------------------------

  /**
   * 誤り報告。作るのは Lambda createReport だけ（ログインしているかと、回数の制限を確かめるため）。
   * 状態（status）の変更は、管理画面から admin グループの人だけが行う（update の API を admin にだけ許す）。
   */
  Report: a
    .model({
      userId: a.string().required(),
      questionId: a.string().required(),
      category: a.enum(["wrong_answer", "unclear", "typo", "other"]),
      comment: a.string(),
      status: a.enum(["open", "in_progress", "done"]),
    })
    /*
      退会（M6）で、本人の報告を探すための索引（GSI）。名前は reportsByUserId。
      退会しても報告は消さず、userId を "deleted" に置き換えて内容だけ残す（05-operations.md 5章）
    */
    .secondaryIndexes((index) => [index("userId")])
    /*
      作る（create）・消す（delete）の API と、変更のお知らせ（subscriptions）は作らない。
      変える（update）の API だけを残し、下の認可ルールで admin グループにだけ許します。
      本人は読むだけ（自分の報告の状態を変えられないように）。
    */
    .disableOperations(["create", "delete", "subscriptions"])
    .authorization((allow) => [
      allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"]),
      allow.group("admin").to(["read", "update"]),
    ]),

  /**
   * 問題の評価。id は "<sub>#<問題ID>"（1人1問1件。2回目は同じ id に上書き）。
   * 書くのは Lambda rateQuestion だけ。admin グループは、管理画面で問題ごとの平均を出すために全員分を読める。
   */
  Rating: a
    .model({
      userId: a.string().required(),
      questionId: a.string().required(),
      score: a.integer().required(),
    })
    // 退会（M6）で、本人の評価をすべて探して消すための索引（GSI）。名前は ratingsByUserId
    .secondaryIndexes((index) => [index("userId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [
      allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"]),
      allow.group("admin").to(["read"]),
    ]),

  /**
   * シェア用のカード（M12）。だれでも id を指定して1件読める（get）が、一覧（list）は作らない。
   * 一覧を許すと、ほかの人のカードを順番に見られてしまうため。userId は公開されるので持たない。
   * 書くのは Lambda createShareCard だけ。id は受験ID（ゲストはトークンの署名）と秘密の鍵から決める
   * （同じ結果は同じカード。amplify/functions/_lib/share-token.ts）
   */
  ShareCard: a
    .model({
      mode: a.string().required(),
      score: a.integer(),
      correctCount: a.integer().required(),
      total: a.integer().required(),
      streak: a.integer(),
      daysToExam: a.integer(),
      ttl: a.integer(), // この時刻（秒）を過ぎたら DynamoDB が自動で消す（TTL の設定は amplify/backend.ts）
    })
    .disableOperations(["mutations", "subscriptions", "list"])
    .authorization((allow) => [allow.guest().to(["read"]), allow.authenticated().to(["read"])]),

  /** 処理済みの Stripe のイベント（M4。同じ通知を2回処理しないため）。今は使っていない（Entitlement と同じ理由で残す） */
  ProcessedStripeEvent: a
    .model({
      eventId: a.string().required(),
      processedAt: a.datetime().required(),
      ttl: a.integer(),
    })
    .identifier(["eventId"])
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  /** 3か月パックの購入記録（M4。二重延長を防ぐ）。今は使っていない（Entitlement と同じ理由で残す） */
  PassPurchase: a
    .model({
      userId: a.string().required(),
      stripeCustomerId: a.string(),
      paidAt: a.datetime().required(),
      expiresBefore: a.datetime(),
      expiresAfter: a.datetime().required(),
    })
    /*
      退会（M6）で、本人の購入の記録をすべて探して消すための索引（GSI）。名前は passPurchasesByUserId。
      購入の記録そのものは Stripe 側に残るので、アプリの DB からは消してよい（05-operations.md 5章）。
      queryField(null) ＝ この索引で検索する API（listPassPurchaseByUserId）を作らない指定。
      このモデルは画面から一切読めない（NO_CLIENT_ACCESS）ので、索引の API も作らず、Lambda だけが使う
    */
    .secondaryIndexes((index) => [index("userId").queryField(null)])
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  /** SNS への投稿の記録（M1.5）。id は "<platform>#<問題ID>" */
  SnsPostLog: a
    .model({
      platform: a.enum(["x", "instagram"]),
      questionId: a.string().required(),
      postedAt: a.datetime().required(),
      postId: a.string(),
      type: a.enum(["question", "answer"]),
    })
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  // -------------------------------------------------------------
  // AWS AI プラクティショナー（apps/aif）の記録（MX-7 後半。2026-11-29。docs/spec/10-multi-exam.md 9-7）
  // -------------------------------------------------------------
  /*
    基本情報の表（ExamSession・Attempt・AnswerHistory）とは別の表にしています（開発者の決定）。
    同じ表に入れると、基本情報のマイページ・解き直し・学習日記などの Lambda が、AWS AI の記録まで読んでしまい、
    すべてに「基本情報だけ」の絞り込みを足す必要があるためです。別の表なら、基本情報の動きは何も変わりません。
    考え方は基本情報の表と同じです：本人は読むだけ、書くのは Lambda だけ（時間や結果を書き換えられないように）。
    AWS AI の問題そのもの（問題文・正解・解説）は DB に入れず、Lambda に同梱しています（apps/aif/scripts/build-sets.ts）。
  */

  /** AWS AI の解答中のセッション。answers は { 問題ID: ["A", "C"] } の形 */
  AifSession: a
    .model({
      userId: a.string().required(),
      setId: a.string().required(),
      startedAt: a.datetime().required(),
      minutes: a.integer(), //   制限時間（分）。練習は時間なしなので空
      deadline: a.datetime(), // 終了時刻。時間なしなら空
      answers: a.json().required(),
      status: a.enum(["in_progress", "submitted"]),
    })
    // 退会のときに本人のセッションを探して消すための索引（名前は aifSessionsByUserId）
    .secondaryIndexes((index) => [index("userId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /** AWS AI の受験1回分の結果。rate は正答率（0〜100）、byDomain は分野別の成績 */
  AifAttempt: a
    .model({
      userId: a.string().required(),
      setId: a.string().required(),
      mode: a.enum(["mock", "practice"]),
      correctCount: a.integer().required(),
      total: a.integer().required(),
      rate: a.integer().required(),
      durationSec: a.integer().required(),
      byDomain: a.json().required(),
      late: a.boolean(), // 締め切りを過ぎて届き、保存済みの解答で採点したか
      submittedAt: a.datetime().required(),
    })
    // マイページで本人の受験を新しい順に読む・退会で消すための索引（名前は aifAttemptsByUserIdAndSubmittedAt）
    .secondaryIndexes((index) => [index("userId").sortKeys(["submittedAt"])])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /**
   * AWS AI の問題ごとの解答の記録。chosen は "A" や "A,C"（選んでいなければ空）。
   * mode は "mock" / "practice" / "single"。1問ずつのモード（single）の記録には attemptId がない（受験の回に属さないため）
   */
  AifAnswerHistory: a
    .model({
      userId: a.string().required(),
      questionId: a.string().required(),
      attemptId: a.string(),
      mode: a.string().required(),
      chosen: a.string(),
      correct: a.boolean().required(),
      answeredAt: a.datetime().required(),
    })
    /*
      本人の記録を新しい順に読む（間違えた問題の振り返り）・退会で消すための索引と、
      1回の受験の記録をまとめて読む（受験の見直し）ための索引。どちらも、あとから足すと本番のテーブルの
      作り直しの手間がかかるので、最初から作っておきます
    */
    .secondaryIndexes((index) => [index("userId").sortKeys(["answeredAt"]), index("attemptId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  // -------------------------------------------------------------
  // AWS 認定（クラウドプラクティショナー CLF・ソリューションアーキテクト アソシエイト SAA）の記録
  // （AWS-7。2026-12-02。docs/spec/13-aws-clf-saa.md 4-3 の案2）
  // -------------------------------------------------------------
  /*
    AWS AI の表（Aif*）と同じ形ですが、別の表にしています（開発者の決定 Q3）。
    公開中の AWS AI の表と Lambda に手を入れずに済み、CLF・SAA で失敗しても AWS AI の記録や動きが変わらないためです。
    1つの表に複数の試験の記録が入るので、どの行にも試験の ID（exam："clf" | "saa"）を持たせ、
    マイページ・1問ずつ・入口は exam で絞ります（ID の頭だけに頼らない）。
    exam を enum（決まった値だけ）にしないのは、このあと試験を足すとき（G検定など）に、表の形を変えずに済ませるためです。
    どの値を受け付けるかは、Lambda が packages/cert-core の parseExamId で確かめます。
    考え方は AWS AI と同じです：本人は読むだけ、書くのは Lambda だけ。問題・正解・解説は DB に入れず Lambda に同梱します。
  */

  /** AWS 認定の解答中のセッション。answers は { 問題ID: ["A", "C"] } の形 */
  CertSession: a
    .model({
      exam: a.string().required(), // 試験の ID（"clf" | "saa"）
      userId: a.string().required(),
      setId: a.string().required(),
      startedAt: a.datetime().required(),
      minutes: a.integer(), //   制限時間（分）。練習は時間なしなので空
      deadline: a.datetime(), // 終了時刻。時間なしなら空
      answers: a.json().required(),
      status: a.enum(["in_progress", "submitted"]),
    })
    // 続きから再開・退会のときに本人のセッションを探すための索引（名前は certSessionsByUserId）
    .secondaryIndexes((index) => [index("userId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /** AWS 認定の受験1回分の結果。rate は正答率（0〜100）、byDomain は分野別の成績 */
  CertAttempt: a
    .model({
      exam: a.string().required(),
      userId: a.string().required(),
      setId: a.string().required(),
      mode: a.enum(["mock", "practice"]),
      correctCount: a.integer().required(),
      total: a.integer().required(),
      rate: a.integer().required(),
      durationSec: a.integer().required(),
      byDomain: a.json().required(),
      late: a.boolean(), // 締め切りを過ぎて届き、保存済みの解答で採点したか
      submittedAt: a.datetime().required(),
    })
    // マイページで本人の受験を新しい順に読む・退会で消すための索引（名前は certAttemptsByUserIdAndSubmittedAt）
    .secondaryIndexes((index) => [index("userId").sortKeys(["submittedAt"])])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  /**
   * AWS 認定の問題ごとの解答の記録。chosen は "A" や "A,C"（選んでいなければ空）。
   * mode は "mock" / "practice" / "single"。1問ずつのモード（single）の記録には attemptId がない
   */
  CertAnswerHistory: a
    .model({
      exam: a.string().required(),
      userId: a.string().required(),
      questionId: a.string().required(),
      attemptId: a.string(),
      mode: a.string().required(),
      chosen: a.string(),
      correct: a.boolean().required(),
      answeredAt: a.datetime().required(),
    })
    // 本人の記録を読む（1問ずつ・マイページ・退会）索引と、1回の受験の記録をまとめて読む（見直し）索引
    .secondaryIndexes((index) => [index("userId").sortKeys(["answeredAt"]), index("attemptId")])
    .disableOperations(READ_ONLY)
    .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),

  // -------------------------------------------------------------
  // カスタム操作（Lambda で作る API。docs/spec/02-data-model.md 2-4）
  // 結果の形が複雑なので、返り値は JSON（a.json）にしている
  // -------------------------------------------------------------

  /** セットの本文を返す。ゲストは模擬試験の第1〜3回・練習の第1〜5回だけ（shared/guest-access.ts） */
  getSet: a
    .query()
    .arguments({ setId: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(getSet))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /** 解答セッションを作る（ログインユーザー）。minutes が空なら制限なし */
  startSession: a
    .mutation()
    .arguments({ setId: a.string().required(), minutes: a.integer() })
    .returns(a.json())
    .handler(a.handler.function(startSession))
    .authorization((allow) => [allow.authenticated()]),

  /** 途中保存（本人のセッションのみ。締め切りまで） */
  saveSession: a
    .mutation()
    .arguments({
      sessionId: a.id().required(),
      answers: a.json().required(),
      flags: a.json().required(),
      current: a.integer(),
    })
    .returns(a.json())
    .handler(a.handler.function(saveSession))
    .authorization((allow) => [allow.authenticated()]),

  /** 提出して採点する（本人のセッションのみ。2回目は拒否） */
  submitAttempt: a
    .mutation()
    .arguments({ sessionId: a.id().required(), answers: a.json(), flags: a.json() })
    .returns(a.json())
    .handler(a.handler.function(submitAttempt))
    .authorization((allow) => [allow.authenticated()]),

  /** ゲストの採点（保存しない）。ゲストは模擬試験の第1〜3回・練習の第1〜5回だけ */
  submitGuestAttempt: a
    .mutation()
    .arguments({ setId: a.string().required(), answers: a.json().required(), durationSec: a.integer() })
    .returns(a.json())
    .handler(a.handler.function(submitGuestAttempt))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /*
    1問ずつモード・解き直し（M3）。解答の記録を本人に結びつけるので、ログインユーザーだけが使える
  */

  /*
    1問ずつモードの問題（分野・細かい分野・難易度で絞る。どれも省略できる。order は出し方。2026-11-29）。
    subCategories・difficulties（2026-12-01）は、細かい分野・難易度を「いくつでも」選ぶための一覧。
    a.string().array() ＝ 文字の一覧（GraphQL の [String]）。中身が決まった値かどうかは Lambda が確かめる
    （AppSync は「文字かどうか」しか見ないため）。1つの値の引数は、古い画面のために残している
  */
  getQuestions: a
    .query()
    .arguments({
      category: a.string(),
      subCategory: a.string(),
      difficulty: a.integer(),
      subCategories: a.string().array(),
      difficulties: a.integer().array(),
      order: a.string(),
    })
    .returns(a.json())
    .handler(a.handler.function(getQuestions))
    .authorization((allow) => [allow.authenticated()]),

  /** 1問ずつモード・解き直しの採点 */
  submitSingle: a
    .mutation()
    .arguments({ questionId: a.string().required(), chosen: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(submitSingle))
    .authorization((allow) => [allow.authenticated()]),

  /*
    マイページ（M9）。どれもログインユーザーが、本人の分だけを扱う（だれの分かは Lambda が sub で決める）。
    受験日の保存も Lambda だけが書く（UserSettings を本人が直接書ける認可ルールにすると、
    ほかの人の sub を id にした設定を先に作られて、その人が設定を作れなくなるおそれがあるため）
  */

  /** 過去の受験の見直し（本人の受験ならどれでも） */
  getReview: a
    .query()
    .arguments({ attemptId: a.id().required() })
    .returns(a.json())
    .handler(a.handler.function(getReview))
    .authorization((allow) => [allow.authenticated()]),

  /** マイページの成績（受験の履歴・模擬試験の得点の推移・苦手分野・間違えた問題） */
  getMyStats: a
    .query()
    .returns(a.json())
    .handler(a.handler.function(getMyStats))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * 本人の受験日を保存する。examDate は "YYYY-MM-DD"、null なら削除。
   * 文字の大きさは別の API（updateFontScale）で保存する。1つの API で両方を受け取ると、
   * 「送らなかった項目」も null として Lambda に届き、「消す」と区別できないため（M5 で確認）
   */
  updateMySettings: a
    .mutation()
    .arguments({ examDate: a.string() })
    .returns(a.json())
    .handler(a.handler.function(updateMySettings))
    .authorization((allow) => [allow.authenticated()]),

  /** 本人の文字の大きさ（%。80〜150 の10刻み）を保存する。null なら削除。中身は updateMySettings と同じ Lambda */
  updateFontScale: a
    .mutation()
    .arguments({ fontScale: a.integer() })
    .returns(a.json())
    .handler(a.handler.function(updateMySettings))
    .authorization((allow) => [allow.authenticated()]),

  /** 間違えた問題の解き直し（まちがえたまま克服していない問題） */
  getRetryQuestions: a
    .query()
    .returns(a.json())
    .handler(a.handler.function(getRetryQuestions))
    .authorization((allow) => [allow.authenticated()]),

  /*
    今日のおすすめ問題（M11。2026-11-22）。ゲストも呼べる。
    選び方は shared/daily-question.ts。ログインした人は苦手分野から、ゲストは範囲（模擬試験 第1〜3回）から日付ごとに。
    SNS の「今日の1問」（/q）とは別のもの。
  */

  /** 今日のおすすめ問題の本文（正解・解説は含まない）。だれの分かは Lambda が sub で決める（ゲストは sub なし） */
  getDailyQuestion: a
    .query()
    .returns(a.json())
    .handler(a.handler.function(getDailyQuestion))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /**
   * 今日のおすすめ問題の、ゲストの採点（記録は残さない）。今日（と昨日）のおすすめ問題でない ID は断る。
   * ログインした人は、記録を残すため submitSingle で採点する
   */
  submitDailyQuestion: a
    .mutation()
    .arguments({ questionId: a.string().required(), chosen: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(submitDailyQuestion))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /*
    誤り報告と評価（M10）。ログインユーザーだけが使える。だれの報告・評価かは、引数ではなくログイン情報（sub）で決める。
  */

  /** 誤りを報告する。category は shared/feedback.ts の REPORT_CATEGORIES のどれか。comment は500文字まで */
  createReport: a
    .mutation()
    .arguments({ questionId: a.string().required(), category: a.string().required(), comment: a.string() })
    .returns(a.json())
    .handler(a.handler.function(createReport))
    .authorization((allow) => [allow.authenticated()]),

  /** 問題を評価する（星1〜5）。同じ問題の2回目は上書き */
  rateQuestion: a
    .mutation()
    .arguments({ questionId: a.string().required(), score: a.integer().required() })
    .returns(a.json())
    .handler(a.handler.function(rateQuestion))
    .authorization((allow) => [allow.authenticated()]),

  /*
    学習日記（M15。03-features.md 11章）。ログインユーザーが、本人の分だけを扱う（だれの分かは Lambda が sub で決める）。
    画面から userId を受け取らないのは、他人の ID を送って、その人の日記を読んだり書いたりできてしまうためです。
  */

  /**
   * 本人の学習日記の1か月分（month は "YYYY-MM"。今月から、365日前を含む月まで）と、
   * その月の日ごとの「解いた問題の数・正解の数」を返す（shared/study-diary.ts の StudyDiaryMonth）
   *
   * 名前を getStudyDiary にせず getMyStudyDiary にしているのは、モデル StudyDiary を作ると、Amplify が
   * 「1件を id で読む」操作を getStudyDiary という名前で自動で作るためです（モデルの名前の前に get を付けた名前）。
   * 同じ名前にすると、sandbox への反映のときに「Query の getStudyDiary を二重に宣言している」というエラーになります
   * （2026-11-21 に反映して見つけた）。「本人の分」を表す My を付けて、getMyStats とそろえました。
   * 中で動く Lambda の名前は getStudyDiary のままです（Lambda の名前は GraphQL の操作の名前とは別のもので、ぶつからないため）。
   */
  getMyStudyDiary: a
    .query()
    .arguments({ month: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(getStudyDiary))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * 本人のその日の日記を保存する。返り値は保存したあとの DiaryEntry（消したときは null）。
   * 時間・気分・メモは「いつも全部送る」決まりで、その日の日記を丸ごと置き換えます。
   * AppSync は、送らなかった引数も null として Lambda に届けるため（updateMySettings の M5 の確認と同じ）、
   * 「送らなかった項目は今のまま残す」という作りにはできないからです。
   * 時間・気分・メモが全部空なら、その日の日記を消します（03-features.md 11-6 の D2）。
   * mood は a.string() で受け取り、Lambda で3つの値のどれかを確かめます
   * （a.enum にすると、ちがう値のときに AppSync の型のエラーになり、画面に出せる日本語のメッセージを返せないため）。
   */
  saveStudyDiary: a
    .mutation()
    .arguments({ date: a.string().required(), minutes: a.integer(), mood: a.string(), memo: a.string() })
    .returns(a.json())
    .handler(a.handler.function(saveStudyDiary))
    .authorization((allow) => [allow.authenticated()]),

  /*
    SNS シェアの結果カードを作る（M12。03-features.md 7章）。attemptId（ログインした本人の受験）か
    token（ゲストの採点で受け取った署名つきトークン）の、どちらか1つを渡す。
    カードの数値は Lambda がサーバーの記録・トークンの中身から取り、画面からは受け取らない。
    返り値は { shareId, card }
  */
  createShareCard: a
    .mutation()
    .arguments({ attemptId: a.string(), token: a.string() })
    .returns(a.json())
    .handler(a.handler.function(createShareCard))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /*
    退会（M6。05-operations.md 5章）。引数はなし。消す相手は Lambda がログイン情報（sub）だけで決める
    （引数で userId を受け取ると、他人の ID を送って、その人のアカウントを消す悪用ができてしまうため）。
    本人のデータの削除 → 最後に Cognito のユーザーの削除、の順に進む。
    途中で失敗しても、もう一度呼べば残りが消える（冪等）。
  */
  deleteAccount: a
    .mutation()
    .returns(a.json())
    .handler(a.handler.function(deleteAccount))
    .authorization((allow) => [allow.authenticated()]),

  /*
    AWS AI プラクティショナー（apps/aif。MX-7 後半）。どれもログインユーザーだけが、本人の分だけを扱う。
    ゲストは apps/aif のサーバーアクションで解く（結果は保存しない。packages/aif-core/src/guest-access.ts）
  */

  /** AWS AI の解答セッションを作り、その回の問題文だけを返す（正解・解説は返さない） */
  startAifSession: a
    .mutation()
    .arguments({ setId: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(startAifSession))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS AI の途中保存（本人のセッションのみ。締め切りまで） */
  saveAifSession: a
    .mutation()
    .arguments({ sessionId: a.id().required(), answers: a.json().required() })
    .returns(a.json())
    .handler(a.handler.function(saveAifSession))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS AI の提出・採点・保存（本人のセッションのみ。2回目は拒否）。採点のあとで正解・解説を返す */
  submitAifAttempt: a
    .mutation()
    .arguments({ sessionId: a.id().required(), answers: a.json() })
    .returns(a.json())
    .handler(a.handler.function(submitAifAttempt))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * AWS AI の「続きから再開」（2026-11-29）。その回の、本人の解答中のセッション（締め切りの前のもの）があれば、
   * 途中の解答と問題文を返す。なければ null
   */
  getAifResume: a
    .query()
    .arguments({ setId: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(getAifResume))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS AI の過去の受験の見直し（本人の受験だけ。解答・正解・解説） */
  getAifReview: a
    .query()
    .arguments({ attemptId: a.id().required() })
    .returns(a.json())
    .handler(a.handler.function(getAifReview))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * AWS AI の1問ずつのモードの問題（分野で絞れる。正解・解説は返さない）。
   * order は出し方（recommended・random・unanswered・wrong。省略はおすすめ順。2026-11-29）
   * domains は分野の番号の一覧（2026-12-01。チェックでいくつでも選べるようにした）。中身は Lambda が確かめる。
   * domain（1つの番号）は、古い画面のために残している
   */
  getAifSingle: a
    .query()
    .arguments({ domain: a.integer(), domains: a.integer().array(), order: a.string() })
    .returns(a.json())
    .handler(a.handler.function(getAifSingle))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS AI の1問ずつのモードの採点（記録を残し、正解・解説を返す） */
  submitAifSingle: a
    .mutation()
    .arguments({ questionId: a.string().required(), answer: a.json().required() })
    .returns(a.json())
    .handler(a.handler.function(submitAifSingle))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS AI のマイページ（受験の履歴・分野別の正答率・連続学習日数） */
  getAifMyStats: a
    .query()
    .returns(a.json())
    .handler(a.handler.function(getAifMyStats))
    .authorization((allow) => [allow.authenticated()]),

  /*
    AWS 認定（CLF・SAA。AWS-7）。AWS AI の8つと同じ役割で、引数の exam（"clf" | "saa"）で試験を選ぶ。
    どれもログインユーザーだけが、本人の分だけを扱う。exam・回・問題が合っているかは Lambda が確かめる。
    ゲストは各サイトのサーバーアクションで解く（結果は保存しない。packages/cert-core/src/guest-access.ts）
  */

  /** AWS 認定の解答セッションを作り、その回の問題文だけを返す（正解・解説は返さない） */
  startCertSession: a
    .mutation()
    .arguments({ exam: a.string().required(), setId: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(startCertSession))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定の途中保存（本人のセッションのみ。締め切りまで） */
  saveCertSession: a
    .mutation()
    .arguments({ sessionId: a.id().required(), answers: a.json().required() })
    .returns(a.json())
    .handler(a.handler.function(saveCertSession))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定の提出・採点・保存（本人のセッションのみ。2回目は拒否）。採点のあとで正解・解説を返す */
  submitCertAttempt: a
    .mutation()
    .arguments({ sessionId: a.id().required(), answers: a.json() })
    .returns(a.json())
    .handler(a.handler.function(submitCertAttempt))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定の「続きから再開」。その回の、本人の解答中のセッション（締め切りの前）があれば途中の解答と問題文。なければ null */
  getCertResume: a
    .query()
    .arguments({ exam: a.string().required(), setId: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(getCertResume))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定の過去の受験の見直し（本人の受験だけ。解答・正解・解説） */
  getCertReview: a
    .query()
    .arguments({ exam: a.string().required(), attemptId: a.id().required() })
    .returns(a.json())
    .handler(a.handler.function(getCertReview))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * AWS 認定の1問ずつのモードの問題（分野の一覧で絞れる。正解・解説は返さない）。
   * order は出し方（recommended・random・unanswered・wrong。省略はおすすめ順）
   */
  getCertSingle: a
    .query()
    .arguments({ exam: a.string().required(), domains: a.integer().array(), order: a.string() })
    .returns(a.json())
    .handler(a.handler.function(getCertSingle))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定の1問ずつのモードの採点（記録を残し、正解・解説を返す） */
  submitCertSingle: a
    .mutation()
    .arguments({ exam: a.string().required(), questionId: a.string().required(), answer: a.json().required() })
    .returns(a.json())
    .handler(a.handler.function(submitCertSingle))
    .authorization((allow) => [allow.authenticated()]),

  /** AWS 認定のマイページ（受験の履歴・分野別の正答率・連続学習日数・1問ずつの記録） */
  getCertMyStats: a
    .query()
    .arguments({ exam: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(getCertMyStats))
    .authorization((allow) => [allow.authenticated()]),

  /**
   * 入口（study-shiken.com）のマイページ：試験ごとの受験の数・最近の正答率・合格の目安・苦手な分野・次にやることと、
   * 連続学習日数（試験をまたいで1つ）。本人の分だけ（だれの分かは Lambda が sub で決める）。返す形は shared/portal-overview.ts
   */
  getPortalOverview: a
    .query()
    .returns(a.json())
    .handler(a.handler.function(getPortalOverview))
    .authorization((allow) => [allow.authenticated()]),
});

/** 画面のコードで使う型（generateClient<Schema>() のように使う） */
export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    /*
      ログインしている人は Cognito のユーザープール（userPool）で、
      ゲストは「ゲスト用の一時的な権限」（identityPool）で API を呼びます。
    */
    defaultAuthorizationMode: "userPool",
  },
});
