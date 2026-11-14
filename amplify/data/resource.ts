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

import { createCheckoutSession } from "../functions/create-checkout-session/resource";
import { createPortalSession } from "../functions/create-portal-session/resource";
import { createReport } from "../functions/create-report/resource";
import { deleteAccount } from "../functions/delete-account/resource";
import { getMyStats } from "../functions/get-my-stats/resource";
import { getQuestions } from "../functions/get-questions/resource";
import { getRetryQuestions } from "../functions/get-retry-questions/resource";
import { getReview } from "../functions/get-review/resource";
import { getSet } from "../functions/get-set/resource";
import { rateQuestion } from "../functions/rate-question/resource";
import { saveSession } from "../functions/save-session/resource";
import { startSession } from "../functions/start-session/resource";
import { submitAttempt } from "../functions/submit-attempt/resource";
import { submitGuestAttempt } from "../functions/submit-guest-attempt/resource";
import { submitSingle } from "../functions/submit-single/resource";
import { updateMySettings } from "../functions/update-my-settings/resource";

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
   * 問題IDが見えても、本文・正解は権利のある人にしか返らないので問題ない（02-data-model.md 2-2）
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

  /** 有料の権利。書くのは決済の Lambda だけ（M4） */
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
  // 誤り報告と評価（M10。docs/spec/03-features.md 5章）
  // -------------------------------------------------------------

  /**
   * 誤り報告。作るのは Lambda createReport だけ（有料会員かどうかと、回数の制限を確かめるため）。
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
   * 一覧を許すと、ほかの人のカードを順番に見られてしまうため。userId は公開されるので持たない
   */
  ShareCard: a
    .model({
      mode: a.string().required(),
      score: a.integer(),
      correctCount: a.integer().required(),
      total: a.integer().required(),
      streak: a.integer(),
      daysToExam: a.integer(),
      ttl: a.integer(), // この時刻（秒）を過ぎたら DynamoDB が自動で消す（TTL の設定は M12）
    })
    .disableOperations(["mutations", "subscriptions", "list"])
    .authorization((allow) => [allow.guest().to(["read"]), allow.authenticated().to(["read"])]),

  /** 処理済みの Stripe のイベント（M4。同じ通知を2回処理しないため） */
  ProcessedStripeEvent: a
    .model({
      eventId: a.string().required(),
      processedAt: a.datetime().required(),
      ttl: a.integer(),
    })
    .identifier(["eventId"])
    .disableOperations(NO_CLIENT_ACCESS)
    .authorization((allow) => [allow.group("admin").to(["read"])]),

  /** 3か月パックの購入記録（M4。二重延長を防ぐ） */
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
  // カスタム操作（Lambda で作る API。docs/spec/02-data-model.md 2-4）
  // 結果の形が複雑なので、返り値は JSON（a.json）にしている
  // -------------------------------------------------------------

  /** セットの本文を返す。無料セットはゲストも、有料セットは有料会員だけ */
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

  /** ゲストの採点（無料セットのみ。保存しない） */
  submitGuestAttempt: a
    .mutation()
    .arguments({ setId: a.string().required(), answers: a.json().required(), durationSec: a.integer() })
    .returns(a.json())
    .handler(a.handler.function(submitGuestAttempt))
    .authorization((allow) => [allow.guest(), allow.authenticated()]),

  /*
    1問ずつモード・解き直し（M3）。認可ルールは「ログインユーザー」までにして、
    有料会員かどうかは Lambda の中で確かめる（AppSync の認可ルールでは、権利の期限までは分からないため）
  */

  /** 1問ずつモードの問題（分野・細かい分野・難易度で絞る。どれも省略できる） */
  getQuestions: a
    .query()
    .arguments({ category: a.string(), subCategory: a.string(), difficulty: a.integer() })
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
    課金（M4）。画面から届いた origin（戻り先のサイト）は、Lambda が許可した一覧と照らし合わせる。
    支払いが終わっても、ここでは有料にしない（有料にするのは Stripe の Webhook だけ。04-billing.md 4-1）
  */

  /** 支払いフォームの準備。plan は "monthly"（月額）か "pass"（3か月パック）。返り値は clientSecret */
  createCheckoutSession: a
    .mutation()
    .arguments({ plan: a.string().required(), origin: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(createCheckoutSession))
    .authorization((allow) => [allow.authenticated()]),

  /** プランの管理画面（Stripe Customer Portal）の URL */
  createPortalSession: a
    .mutation()
    .arguments({ origin: a.string().required() })
    .returns(a.json())
    .handler(a.handler.function(createPortalSession))
    .authorization((allow) => [allow.authenticated()]),

  /*
    マイページ（M9）。どれもログインユーザーが、本人の分だけを扱う（だれの分かは Lambda が sub で決める）。
    受験日の保存も Lambda だけが書く（UserSettings を本人が直接書ける認可ルールにすると、
    ほかの人の sub を id にした設定を先に作られて、その人が設定を作れなくなるおそれがあるため）
  */

  /** 過去の受験の見直し。有料会員は全部、無料会員は直近1回だけ（有料セットなら得点と正誤だけ） */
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
    誤り報告と評価（M10）。認可ルールは「ログインユーザー」までにして、有料会員かどうかは Lambda の中で確かめる
    （1問ずつモードと同じ理由）。だれの報告・評価かは、引数ではなくログイン情報（sub）で決める。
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
    退会（M6。05-operations.md 5章）。引数はなし。消す相手は Lambda がログイン情報（sub）だけで決める
    （引数で userId を受け取ると、他人の ID を送って、その人のアカウントを消す悪用ができてしまうため）。
    月額プランの即時解約 → 本人のデータの削除 → 最後に Cognito のユーザーの削除、の順に進む。
    途中で失敗しても、もう一度呼べば残りが消える（冪等）。
  */
  deleteAccount: a
    .mutation()
    .returns(a.json())
    .handler(a.handler.function(deleteAccount))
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
