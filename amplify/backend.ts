/*
  ================================================================
  バックエンド全体の組み立て
  ================================================================
  認証（auth）・データ（data）・Lambda 関数を1つにまとめ、
  「どの関数が、どのテーブルを、読めるか・書けるか」をここで決めます。

  ■ 最小権限の原則
    Lambda には、その関数が使うテーブルにだけ、必要な操作（読むだけ／読み書き）の権限を付けます。
    例えば getSet は正解・解説のテーブル（QuestionKey）を読めません。
    万一 getSet にまちがいがあっても、正解を返してしまうことがないようにするためです。
    allow.resource(fn) を使わないのは、それがスキーマ全体への権限になってしまうためです（02-data-model.md 2-3）。

  ■ テーブル名の受け渡し
    テーブル名はデプロイするまで決まらない（環境ごとに違う）ので、
    Lambda には環境変数 TABLE_〜 で、投入スクリプトには amplify_outputs.json の custom で渡します。
*/

import { defineBackend } from "@aws-amplify/backend";
import type { ITable } from "aws-cdk-lib/aws-dynamodb";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { FunctionUrlAuthType } from "aws-cdk-lib/aws-lambda";

import { USER_ID_INDEX, type UserIdIndexModel } from "../shared/account-deletion";
import { NOREPLY_EMAIL, SITE_ORIGIN } from "../shared/brand";
import { auth } from "./auth/resource";
import { data } from "./data/resource";
import { createCheckoutSession } from "./functions/create-checkout-session/resource";
import { createPortalSession } from "./functions/create-portal-session/resource";
import { createReport } from "./functions/create-report/resource";
import { deleteAccount } from "./functions/delete-account/resource";
import { getMyStats } from "./functions/get-my-stats/resource";
import { getQuestions } from "./functions/get-questions/resource";
import { getRetryQuestions } from "./functions/get-retry-questions/resource";
import { getReview } from "./functions/get-review/resource";
import { getSet } from "./functions/get-set/resource";
import { passExpiryNotice } from "./functions/pass-expiry-notice/resource";
import { rateQuestion } from "./functions/rate-question/resource";
import { saveSession } from "./functions/save-session/resource";
import { snsDailyPost } from "./functions/sns-daily-post/resource";
import { startSession } from "./functions/start-session/resource";
import { submitAttempt } from "./functions/submit-attempt/resource";
import { submitGuestAttempt } from "./functions/submit-guest-attempt/resource";
import { stripeWebhook } from "./functions/stripe-webhook/resource";
import { submitSingle } from "./functions/submit-single/resource";
import { updateMySettings } from "./functions/update-my-settings/resource";

const backend = defineBackend({
  auth,
  data,
  getSet,
  startSession,
  saveSession,
  submitAttempt,
  submitGuestAttempt,
  getQuestions,
  submitSingle,
  getRetryQuestions,
  createCheckoutSession,
  createPortalSession,
  stripeWebhook,
  passExpiryNotice,
  getReview,
  getMyStats,
  updateMySettings,
  deleteAccount,
  createReport,
  rateQuestion,
  snsDailyPost,
});

/** データモデルのテーブル（モデルの名前 → テーブル） */
const tables = backend.data.resources.tables;

/** 環境変数の名前と、モデルの名前の対応 */
const TABLE_ENV = {
  TABLE_QUESTION: "Question",
  TABLE_QUESTION_KEY: "QuestionKey",
  TABLE_EXAM_SET: "ExamSet",
  TABLE_EXAM_SESSION: "ExamSession",
  TABLE_ATTEMPT: "Attempt",
  TABLE_ANSWER_HISTORY: "AnswerHistory",
  TABLE_ENTITLEMENT: "Entitlement",
  TABLE_PASS_PURCHASE: "PassPurchase",
  TABLE_PROCESSED_STRIPE_EVENT: "ProcessedStripeEvent",
  TABLE_USER_SETTINGS: "UserSettings",
  TABLE_USER_STATS: "UserStats",
  TABLE_REPORT: "Report",
  TABLE_RATING: "Rating",
  TABLE_SNS_POST_LOG: "SnsPostLog",
} as const;
type TableEnv = keyof typeof TABLE_ENV;

/** 関数ごとの「読むだけのテーブル」と「読み書きするテーブル」 */
type Access = { read: TableEnv[]; write: TableEnv[] };

const ACCESS: [typeof backend.getSet, Access][] = [
  // セットの本文を返す：正解・解説（QuestionKey）は読めない
  [backend.getSet, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_ENTITLEMENT"], write: [] }],
  [backend.startSession, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_ENTITLEMENT"], write: ["TABLE_EXAM_SESSION"] }],
  [backend.saveSession, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION"], write: ["TABLE_EXAM_SESSION"] }],
  [
    backend.submitAttempt,
    {
      read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY", "TABLE_ENTITLEMENT"],
      write: ["TABLE_EXAM_SESSION", "TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY"],
    },
  ],
  // ゲストの採点：何も保存しないので、書き込みの権限はなし
  [backend.submitGuestAttempt, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY"], write: [] }],
  // 1問ずつモード・解き直し（M3）。正解・解説（QuestionKey）を読めるのは、採点する submitSingle だけ
  [backend.getQuestions, { read: ["TABLE_QUESTION", "TABLE_ANSWER_HISTORY", "TABLE_ENTITLEMENT"], write: [] }],
  [
    backend.submitSingle,
    { read: ["TABLE_QUESTION", "TABLE_QUESTION_KEY", "TABLE_ENTITLEMENT"], write: ["TABLE_ANSWER_HISTORY"] },
  ],
  [backend.getRetryQuestions, { read: ["TABLE_QUESTION", "TABLE_ANSWER_HISTORY", "TABLE_ENTITLEMENT"], write: [] }],
  // 課金（M4）。Entitlement を書けるのは、この2つ（と、M6 の退会）だけ。問題・正解のテーブルは読めない
  [backend.createCheckoutSession, { read: [], write: ["TABLE_ENTITLEMENT"] }],
  [backend.createPortalSession, { read: ["TABLE_ENTITLEMENT"], write: [] }],
  [
    backend.stripeWebhook,
    { read: [], write: ["TABLE_ENTITLEMENT", "TABLE_PASS_PURCHASE", "TABLE_PROCESSED_STRIPE_EVENT"] },
  ],
  // パックの期限のお知らせ：Entitlement を読むだけ
  [backend.passExpiryNotice, { read: ["TABLE_ENTITLEMENT"], write: [] }],
  // マイページ（M9）。正解・解説（QuestionKey）を読めるのは、見直しの getReview だけ
  [
    backend.getReview,
    {
      read: ["TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY", "TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY", "TABLE_ENTITLEMENT"],
      write: [],
    },
  ],
  [
    backend.getMyStats,
    { read: ["TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY", "TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_ENTITLEMENT"], write: [] },
  ],
  [backend.updateMySettings, { read: [], write: ["TABLE_USER_SETTINGS"] }],
  /*
    誤り報告と評価（M10）。どちらも、問題があるかの確認（Question）と、有料会員かの確認（Entitlement）を読む。
    正解・解説（QuestionKey）は読めない。報告は、連続投稿の制限の値を UserStats に書く
  */
  [backend.createReport, { read: ["TABLE_QUESTION", "TABLE_ENTITLEMENT"], write: ["TABLE_REPORT", "TABLE_USER_STATS"] }],
  [backend.rateQuestion, { read: ["TABLE_QUESTION", "TABLE_ENTITLEMENT"], write: ["TABLE_RATING"] }],
  /*
    X への自動投稿（M1.5）。読み書きするのは、投稿の記録（SnsPostLog）だけ。
    問題プール・正解・利用者のデータのテーブルは、どれも読めない（配信専用の問題は、プログラムに取り込んである）
  */
  [backend.snsDailyPost, { read: [], write: ["TABLE_SNS_POST_LOG"] }],
  /*
    退会（M6）。本人のデータを消すので、利用者のデータのテーブルすべてに読み書き（消す・書き換える）の権限が要る。
    問題・正解・セットのテーブル（Question・QuestionKey・ExamSet）は読めない（退会には不要なため）。
    2026-11-10 開発者の了承済み（下の索引への Query・Cognito の AdminDeleteUser も同じ）
  */
  [
    backend.deleteAccount,
    {
      read: [],
      write: [
        "TABLE_EXAM_SESSION",
        "TABLE_ATTEMPT",
        "TABLE_ANSWER_HISTORY",
        "TABLE_ENTITLEMENT",
        "TABLE_USER_SETTINGS",
        "TABLE_USER_STATS",
        "TABLE_REPORT",
        "TABLE_RATING",
        "TABLE_PASS_PURCHASE",
      ],
    },
  ],
];

for (const [fn, access] of ACCESS) {
  const lambda = fn.resources.lambda;
  const grant = (env: TableEnv, table: ITable, canWrite: boolean) => {
    // grantReadData ＝ 読むだけの権限、grantReadWriteData ＝ 読み書きの権限を付ける
    if (canWrite) table.grantReadWriteData(lambda);
    else table.grantReadData(lambda);
    fn.addEnvironment(env, table.tableName);
  };
  for (const env of access.read) grant(env, tables[TABLE_ENV[env]], false);
  for (const env of access.write) grant(env, tables[TABLE_ENV[env]], true);
}

/*
  ■ AnswerHistory の索引（GSI）を使った検索の権限（M3）
    1問ずつモード・解き直しでは、「その人の解答の記録」を、userId の索引（GSI）で検索します。
    ところが、Amplify のテーブルに grantReadData を付けても、索引への検索（Query）の権限は付きません
    （索引は「テーブル名/index/索引名」という別の場所として扱われるため）。
    そこで、AnswerHistory を読む関数にだけ、この1つの索引への Query だけを許可します（最小権限の原則）。
    索引の名前は amplify/functions/_lib/db.ts の HISTORY_BY_USER_INDEX と同じです。
*/
/*
  ■ Entitlement の索引（stripeCustomerId）を使った検索の権限（M4）
    Webhook は「Stripe の Customer ID → どの利用者か」を、この索引で調べます。
    AnswerHistory と同じ理由（grantReadData では索引への Query が付かない）で、この1つの索引への Query だけを許可します。
*/
backend.stripeWebhook.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ["dynamodb:Query"],
    resources: [`${tables.Entitlement.tableArn}/index/entitlementsByStripeCustomerId`],
  }),
);

/*
  ■ 支払いのあとの戻り先として許可するサイト（環境変数 APP_ORIGINS）
    createCheckoutSession・createPortalSession は、画面から届いた origin がこの一覧にあるときだけ使います
    （他人のサイトへ移動させる罠〈オープンリダイレクト〉に使われないように。_lib/stripe.ts の allowedOrigin）。
      sandbox  … 手元の開発サーバー（http://localhost:3000）
      ブランチ … Amplify Hosting の URL（https://<ブランチ名>.<アプリID>.amplifyapp.com）
      main     … 上に加えて、独自ドメイン（M7。shared/brand.ts の SITE_ORIGIN）を先頭に置く
    先頭のものは、パックの期限のお知らせのメールの中のリンクにも使います（pass-expiry-notice/handler.ts）。
    本番の利用者には独自ドメインのリンクを送りたいので、main では独自ドメインを先頭にします。
    "amplify-backend-namespace" は、ブランチのときは Amplify のアプリID が入る設定値です。
*/
const backendType = String(backend.stack.node.tryGetContext("amplify-backend-type") ?? "unknown");
const backendName = String(backend.stack.node.tryGetContext("amplify-backend-name") ?? "unknown");
const backendNamespace = String(backend.stack.node.tryGetContext("amplify-backend-namespace") ?? "unknown");
const branchOrigin = `https://${backendName}.${backendNamespace}.amplifyapp.com`;
const appOrigins =
  backendType === "sandbox"
    ? ["http://localhost:3000"]
    : backendName === "main"
      ? [SITE_ORIGIN, branchOrigin]
      : [branchOrigin];
// createReport（M10）は、管理者へのメールの中の「管理画面の URL」に、先頭のものを使う
// snsDailyPost（M1.5）は、投稿に付けるリンクと、問題の画像を取ってくる URL に、先頭のものを使う
for (const fn of [
  backend.createCheckoutSession,
  backend.createPortalSession,
  backend.passExpiryNotice,
  backend.createReport,
  backend.snsDailyPost,
]) {
  fn.addEnvironment("APP_ORIGINS", appOrigins.join(","));
}

/*
  ■ X に自動で投稿してよい環境（環境変数 SNS_POST_ENABLED。M1.5）
    snsDailyPost は、どの環境でも毎朝 7:30 に動きます。全部が投稿すると、同じ問題が X に何回も投稿されるので、
    自動で投稿するのは main（本番）だけにします。sandbox・dev では、手で { "force": true } を渡したときだけ
    投稿します（amplify/functions/sns-daily-post/handler.ts）。
*/
const snsPostEnabled = backendType === "branch" && backendName === "main";
backend.snsDailyPost.addEnvironment("SNS_POST_ENABLED", String(snsPostEnabled));

/*
  ■ Stripe の本番モードの鍵を使ってよい環境（環境変数 STRIPE_ALLOW_LIVE_KEY）
    Stripe の API を呼ぶ Lambda（_lib/stripe.ts を使うもの）は、この値が "true" のときだけ
    本番モードの鍵（sk_live_・rk_live_）を受け付けます。"true" にするのは main（本番）だけです。
    dev・sandbox は開発と確認のための環境なので、そこで本番の鍵が使われると、
    テストのつもりの操作で本当に請求してしまうためです（shared/billing.ts の stripeKeyProblem）。
    テストモードの鍵は、どの環境でも使えます（本番も、本番の鍵に切り替えるまではテストモードで動く）。
*/
const allowLiveStripeKey = backendType === "branch" && backendName === "main";
for (const fn of [backend.createCheckoutSession, backend.createPortalSession, backend.deleteAccount, backend.stripeWebhook]) {
  fn.addEnvironment("STRIPE_ALLOW_LIVE_KEY", String(allowLiveStripeKey));
}

/*
  ■ パックの期限のお知らせ（M4）に必要な権限
    - Cognito：メールアドレスを読むために、利用者の情報を1人分読む操作（AdminGetUser）だけ
    - SES：メールを送る操作（SendEmail）だけ。SES のサンドボックス（本番利用の申請前）では、
      送信元と送り先の両方が「検証済みの ID」である必要があり、その両方に権限が要るので、
      このアカウント・リージョンの ID（identity/*）を対象にしています。
      また、SES に「既定の設定セット」（configuration set ＝ 送信の記録などの設定のまとまり。
      コンソールで SES を始めたときに自動で作られることがある）があると、それに対する権限も必要なので、
      設定セット（configuration-set/*）も対象にしています（操作は送信だけ。2026-11-09 開発者の了承済み）
*/
const userPool = backend.auth.resources.userPool;

/*
  ■ 確認コードのメールの送信元の SES の ID（M7。auth/resource.ts の senders.email）
    Amplify は、送信元のアドレスから「メールアドレス単位の ID」の ARN（identity/noreply@study-shiken.com）を作って
    Cognito に渡します。ところが SES で確認しているのは「ドメイン単位の ID」（identity/study-shiken.com）だけで、
    アドレス単位の ID はありません。そのため、新しく設定する環境（dev ブランチ）では、Cognito が
    「Email address is not verified」でデプロイを止めました（2026-11-10）。
    ドメインを確認していれば、そのドメインのどのアドレスからでも送れるので、ARN をドメインの ID に置き換えます。
    addPropertyOverride ＝ Amplify が作った CloudFormation の設定のうち、1項目だけを上書きする CDK の機能です。
*/
const senderDomain = NOREPLY_EMAIL.split("@")[1];
backend.auth.resources.cfnResources.cfnUserPool.addPropertyOverride(
  "EmailConfiguration.SourceArn",
  `arn:aws:ses:${backend.stack.region}:${backend.stack.account}:identity/${senderDomain}`,
);

userPool.grant(backend.passExpiryNotice.resources.lambda, "cognito-idp:AdminGetUser");
backend.passExpiryNotice.addEnvironment("USER_POOL_ID", userPool.userPoolId);
/*
  SES でメールを送る権限。パックの期限のお知らせ、誤り報告の管理者への通知（M10）、
  X への自動投稿が失敗したときの開発者への通知（M1.5）の3つに付ける。
  付けるのは、上の説明と同じ「送信の操作だけ」（Cognito の権限は、お知らせのほうだけ）。
*/
for (const fn of [backend.passExpiryNotice, backend.createReport, backend.snsDailyPost]) {
  fn.resources.lambda.addToRolePolicy(
    new PolicyStatement({
      actions: ["ses:SendEmail"],
      resources: [
        `arn:aws:ses:${backend.stack.region}:${backend.stack.account}:identity/*`,
        `arn:aws:ses:${backend.stack.region}:${backend.stack.account}:configuration-set/*`,
      ],
    }),
  );
}

/*
  ■ Webhook の URL（Function URL）
    Function URL ＝ Lambda に、インターネットから直接呼べる URL を付ける機能。
    authType: NONE（だれでも呼べる）にしているのは、呼ぶのが Stripe で、AWS のログイン情報を持っていないためです。
    だれでも呼べる代わりに、Lambda の中で Stripe の署名を必ず確かめ、正しくなければ何もしません（handler.ts）。
*/
const webhookUrl = backend.stripeWebhook.resources.lambda.addFunctionUrl({ authType: FunctionUrlAuthType.NONE });

/*
  ■ マイページ（M9）の索引（GSI）を使った検索の権限
    getReview・getMyStats は「本人の受験を新しい順に」（Attempt の userId＋submittedAt の索引）、
    getReview は「その受験の1問ごとの記録」（AnswerHistory の attemptId の索引）を検索します。
    AnswerHistory の userId の索引（下の HISTORY_INDEX_ARN）は、getMyStats も使います（ACCESS から自動で付く）。
*/
const ATTEMPT_BY_USER_INDEX_ARN = `${tables.Attempt.tableArn}/index/attemptsByUserIdAndSubmittedAt`;
const HISTORY_BY_ATTEMPT_INDEX_ARN = `${tables.AnswerHistory.tableArn}/index/answerHistoriesByAttemptId`;
for (const fn of [backend.getReview, backend.getMyStats]) {
  fn.resources.lambda.addToRolePolicy(
    new PolicyStatement({ actions: ["dynamodb:Query"], resources: [ATTEMPT_BY_USER_INDEX_ARN] }),
  );
}
backend.getReview.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ["dynamodb:Query"], resources: [HISTORY_BY_ATTEMPT_INDEX_ARN] }),
);

const HISTORY_INDEX_ARN = `${tables.AnswerHistory.tableArn}/index/answerHistoriesByUserIdAndAnsweredAt`;
for (const [fn, access] of ACCESS) {
  const usesHistory = [...access.read, ...access.write].includes("TABLE_ANSWER_HISTORY");
  const queriesHistory = fn !== backend.submitAttempt; // submitAttempt は書き込むだけで、検索はしない
  if (usesHistory && queriesHistory) {
    fn.resources.lambda.addToRolePolicy(
      new PolicyStatement({ actions: ["dynamodb:Query"], resources: [HISTORY_INDEX_ARN] }),
    );
  }
}

/*
  ■ 退会（M6）に必要な、索引への検索と Cognito の権限（2026-11-10 開発者の了承済み。これ以上の権限は付けない）
    deleteAccount は、本人のデータを「userId の索引（GSI）」で探して消します。
    grantReadWriteData では索引への Query が付かない（上の AnswerHistory の説明と同じ理由）ので、
    各テーブルの userId の索引への Query だけを許可します。
    索引の名前は、Lambda が検索に使うのと同じ一覧（shared/account-deletion.ts の USER_ID_INDEX）から作ります。
    名前を2か所に手で書くと、片方だけ直したときに「権限のない索引を検索して失敗する」おそれがあるためです。
    AnswerHistory の userId の索引は、上のくり返しで ACCESS から自動で付くので、ここでは除きます。
    Cognito は、ユーザーを1人消す操作（AdminDeleteUser）だけを許可します。
*/
const DELETE_ACCOUNT_INDEX_ARNS = (Object.keys(USER_ID_INDEX) as UserIdIndexModel[])
  .filter((model) => model !== "AnswerHistory")
  .map((model) => `${tables[model].tableArn}/index/${USER_ID_INDEX[model]}`);
backend.deleteAccount.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ["dynamodb:Query"], resources: DELETE_ACCOUNT_INDEX_ARNS }),
);
userPool.grant(backend.deleteAccount.resources.lambda, "cognito-idp:AdminDeleteUser");
backend.deleteAccount.addEnvironment("USER_POOL_ID", userPool.userPoolId);

/*
  ■ バックアップ：ポイントインタイムリカバリ（PITR）（M6。05-operations.md 4章）
    PITR ＝ DynamoDB のテーブルを、過去35日のうちの好きな時刻の状態に戻せるようにする機能。
    誤って消した・壊したときに戻せるよう、本番（main ブランチ）のすべてのテーブルで有効にします。
    sandbox（開発者ごとの環境）と dev ブランチでは有効にしません（開発者の決定）。
      - そこのデータは、問題は投入スクリプト（content/questions は Git にある）で、利用者のデータはテスト用なので、
        なくなっても作り直せる
      - PITR はテーブルの大きさに応じて料金がかかるため、必要のない環境では付けない
    cfnResources.amplifyDynamoDbTables は、Amplify が作るテーブルの CloudFormation の設定（モデルの名前 → テーブル）。
    書き方は Amplify Gen 2 の公式ドキュメント
    https://docs.amplify.aws/react/build-a-backend/data/override-resources/ のとおりです。
*/
if (backendType === "branch" && backendName === "main") {
  for (const table of Object.values(backend.data.resources.cfnResources.amplifyDynamoDbTables)) {
    table.pointInTimeRecoveryEnabled = true;
  }
}

/*
  投入スクリプト（scripts/seed.ts）と、sandbox 専用の権利の書き換えスクリプト
  （scripts/dev-set-entitlement.ts）がテーブル名を知れるように、amplify_outputs.json に出力します。
*/
backend.addOutput({
  custom: {
    /*
      このバックエンドが sandbox（開発者ごとの開発環境）か、branch（Amplify Hosting のブランチ環境＝本番など）か。
      "amplify-backend-type" は、Amplify がデプロイのときに入れる設定値です。
      権利を書き換えるスクリプトは、これが "sandbox" のときだけ動くようにしています（本番の利用者の権利を
      誤って書き換えないため）。
    */
    backendType,
    /*
      ブランチの名前（branch のとき。例："dev"、"main"）。sandbox のときは sandbox の名前が入る。
      "amplify-backend-name" も、Amplify がデプロイのときに入れる設定値です。
      投入スクリプトが「dev に入れるつもりで本番（main）に入れてしまう」取り違えを防ぐのに使います。
    */
    branchName: backendName,
    // Stripe に登録する Webhook の URL（scripts/stripe-setup.ts が読む）
    stripeWebhookUrl: webhookUrl.url,
    tables: {
      Question: tables.Question.tableName,
      QuestionKey: tables.QuestionKey.tableName,
      ExamSet: tables.ExamSet.tableName,
      Entitlement: tables.Entitlement.tableName,
      // 認可のテスト（tests/integration）で、締め切りを過ぎた状態を作るために使う（sandbox のみ）
      ExamSession: tables.ExamSession.tableName,
      // 課金のテスト（tests/integration/billing.test.ts）で、パックの延長の記録を確かめる・戻すために使う
      AnswerHistory: tables.AnswerHistory.tableName,
      PassPurchase: tables.PassPurchase.tableName,
      ProcessedStripeEvent: tables.ProcessedStripeEvent.tableName,
      // 退会のテスト（M6）で、本人のデータが消えた・誤り報告が本人と結びつかなくなったことを確かめるために使う
      Attempt: tables.Attempt.tableName,
      UserSettings: tables.UserSettings.tableName,
      UserStats: tables.UserStats.tableName,
      Report: tables.Report.tableName,
      Rating: tables.Rating.tableName,
    },
  },
});
