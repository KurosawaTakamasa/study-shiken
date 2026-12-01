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

import { CERT_HISTORY_BY_ATTEMPT_INDEX, USER_ID_INDEX, type UserIdIndexModel } from "../shared/account-deletion";
import { NOREPLY_EMAIL, SITE_ORIGIN } from "../shared/brand";
import { auth } from "./auth/resource";
import { data } from "./data/resource";
import { createReport } from "./functions/create-report/resource";
import { createShareCard } from "./functions/create-share-card/resource";
import { deleteAccount } from "./functions/delete-account/resource";
import { getMyStats } from "./functions/get-my-stats/resource";
import { getQuestions } from "./functions/get-questions/resource";
import { getDailyQuestion } from "./functions/get-daily-question/resource";
import { getRetryQuestions } from "./functions/get-retry-questions/resource";
import { getReview } from "./functions/get-review/resource";
import { getSet } from "./functions/get-set/resource";
import { getStudyDiary } from "./functions/get-study-diary/resource";
import { rateQuestion } from "./functions/rate-question/resource";
import { saveSession } from "./functions/save-session/resource";
import { saveStudyDiary } from "./functions/save-study-diary/resource";
import { snsDailyPost } from "./functions/sns-daily-post/resource";
import { startSession } from "./functions/start-session/resource";
import { submitAttempt } from "./functions/submit-attempt/resource";
import { submitDailyQuestion } from "./functions/submit-daily-question/resource";
import { submitGuestAttempt } from "./functions/submit-guest-attempt/resource";
import { submitSingle } from "./functions/submit-single/resource";
import { updateMySettings } from "./functions/update-my-settings/resource";
// AWS AI プラクティショナー（apps/aif。MX-7 後半）
import { getAifMyStats } from "./functions/aif-get-my-stats/resource";
import { saveAifSession } from "./functions/aif-save-session/resource";
import { startAifSession } from "./functions/aif-start-session/resource";
import { submitAifAttempt } from "./functions/aif-submit-attempt/resource";
import { getAifResume } from "./functions/aif-get-resume/resource";
import { getAifReview } from "./functions/aif-get-review/resource";
import { getAifSingle } from "./functions/aif-get-single/resource";
import { submitAifSingle } from "./functions/aif-submit-single/resource";
// AWS 認定 CLF・SAA で共通（AWS-7。2026-12-02。docs/spec/13-aws-clf-saa.md 4-3）
import { getCertMyStats } from "./functions/cert-get-my-stats/resource";
import { getCertResume } from "./functions/cert-get-resume/resource";
import { getCertReview } from "./functions/cert-get-review/resource";
import { getCertSingle } from "./functions/cert-get-single/resource";
import { saveCertSession } from "./functions/cert-save-session/resource";
import { startCertSession } from "./functions/cert-start-session/resource";
import { submitCertAttempt } from "./functions/cert-submit-attempt/resource";
import { submitCertSingle } from "./functions/cert-submit-single/resource";
import { getPortalOverview } from "./functions/portal-get-overview/resource";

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
  getDailyQuestion,
  submitDailyQuestion,
  getReview,
  getMyStats,
  updateMySettings,
  deleteAccount,
  createReport,
  rateQuestion,
  snsDailyPost,
  getStudyDiary,
  saveStudyDiary,
  createShareCard,
  startAifSession,
  saveAifSession,
  submitAifAttempt,
  getAifMyStats,
  getAifResume,
  getAifReview,
  getAifSingle,
  submitAifSingle,
  startCertSession,
  saveCertSession,
  submitCertAttempt,
  getCertResume,
  getCertReview,
  getCertSingle,
  submitCertSingle,
  getCertMyStats,
  getPortalOverview,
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
  // 有料プランの記録（2026-11-16 に有料プランをやめた）。退会のときに、残っている古い記録を消すためだけに使う
  TABLE_ENTITLEMENT: "Entitlement",
  TABLE_PASS_PURCHASE: "PassPurchase",
  TABLE_USER_SETTINGS: "UserSettings",
  TABLE_USER_STATS: "UserStats",
  TABLE_REPORT: "Report",
  TABLE_RATING: "Rating",
  TABLE_SNS_POST_LOG: "SnsPostLog",
  TABLE_STUDY_DIARY: "StudyDiary",
  TABLE_SHARE_CARD: "ShareCard",
  // AWS AI プラクティショナーの記録（MX-7 後半。基本情報の表とは別。docs/spec/10-multi-exam.md 9-7）
  TABLE_AIF_SESSION: "AifSession",
  TABLE_AIF_ATTEMPT: "AifAttempt",
  TABLE_AIF_ANSWER_HISTORY: "AifAnswerHistory",
  // AWS 認定 CLF・SAA の記録（AWS-7。AWS AI の表とは別。docs/spec/13-aws-clf-saa.md 4-3）
  TABLE_CERT_SESSION: "CertSession",
  TABLE_CERT_ATTEMPT: "CertAttempt",
  TABLE_CERT_ANSWER_HISTORY: "CertAnswerHistory",
} as const;
type TableEnv = keyof typeof TABLE_ENV;

/** 関数ごとの「読むだけのテーブル」と「読み書きするテーブル」 */
type Access = { read: TableEnv[]; write: TableEnv[] };

const ACCESS: [typeof backend.getSet, Access][] = [
  // セットの本文を返す：正解・解説（QuestionKey）は読めない
  [backend.getSet, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION"], write: [] }],
  [backend.startSession, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION"], write: ["TABLE_EXAM_SESSION"] }],
  [backend.saveSession, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION"], write: ["TABLE_EXAM_SESSION"] }],
  [
    backend.submitAttempt,
    {
      read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY"],
      // UserStats は連続学習日数（M11）の更新のため
      write: ["TABLE_EXAM_SESSION", "TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY", "TABLE_USER_STATS"],
    },
  ],
  // ゲストの採点：何も保存しないので、書き込みの権限はなし
  [backend.submitGuestAttempt, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY"], write: [] }],
  // 1問ずつモード・解き直し（M3）。正解・解説（QuestionKey）を読めるのは、採点する submitSingle だけ
  [backend.getQuestions, { read: ["TABLE_QUESTION", "TABLE_ANSWER_HISTORY"], write: [] }],
  // submitSingle の UserStats は連続学習日数（M11）の更新のため
  [
    backend.submitSingle,
    { read: ["TABLE_QUESTION", "TABLE_QUESTION_KEY"], write: ["TABLE_ANSWER_HISTORY", "TABLE_USER_STATS"] },
  ],
  [backend.getRetryQuestions, { read: ["TABLE_QUESTION", "TABLE_ANSWER_HISTORY"], write: [] }],
  /*
    今日のおすすめ問題（M11）。問題を選ぶ getDailyQuestion は、正解・解説（QuestionKey）を読めない。
    ゲストの採点の submitDailyQuestion は、正解・解説を読むが、何も保存しないので書き込みの権限はなし。
    範囲の問題を決めるため、どちらもセット（ExamSet）を読む
  */
  [backend.getDailyQuestion, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_ANSWER_HISTORY"], write: [] }],
  [backend.submitDailyQuestion, { read: ["TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY"], write: [] }],
  // マイページ（M9）。正解・解説（QuestionKey）を読めるのは、見直しの getReview だけ
  [
    backend.getReview,
    {
      read: ["TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY", "TABLE_EXAM_SET", "TABLE_QUESTION", "TABLE_QUESTION_KEY"],
      write: [],
    },
  ],
  [
    backend.getMyStats,
    { read: ["TABLE_ATTEMPT", "TABLE_ANSWER_HISTORY", "TABLE_EXAM_SET", "TABLE_QUESTION"], write: [] },
  ],
  [backend.updateMySettings, { read: [], write: ["TABLE_USER_SETTINGS"] }],
  /*
    誤り報告と評価（M10）。どちらも、問題があるかの確認（Question）を読む。
    正解・解説（QuestionKey）は読めない。報告は、連続投稿の制限の値を UserStats に書く
  */
  [backend.createReport, { read: ["TABLE_QUESTION"], write: ["TABLE_REPORT", "TABLE_USER_STATS"] }],
  [backend.rateQuestion, { read: ["TABLE_QUESTION"], write: ["TABLE_RATING"] }],
  /*
    X への自動投稿（M1.5）。読み書きするのは、投稿の記録（SnsPostLog）だけ。
    問題プール・正解・利用者のデータのテーブルは、どれも読めない（配信専用の問題は、プログラムに取り込んである）
  */
  [backend.snsDailyPost, { read: [], write: ["TABLE_SNS_POST_LOG"] }],
  /*
    学習日記（M15。03-features.md 11章）。
    getStudyDiary は、日記（StudyDiary）と、その日に解いた問題を数えるための解答の記録（AnswerHistory）を読むだけ。
    AnswerHistory の userId の索引への Query は、下の「AnswerHistory の索引」のくり返しで自動で付く。
    saveStudyDiary が書けるのは日記（StudyDiary）だけ。正解・解説（QuestionKey）や連続学習日数（UserStats）には触らない
    （日記を書いても連続学習日数には数えない。03-features.md 11-6 の D6）
  */
  [backend.getStudyDiary, { read: ["TABLE_STUDY_DIARY", "TABLE_ANSWER_HISTORY"], write: [] }],
  [backend.saveStudyDiary, { read: [], write: ["TABLE_STUDY_DIARY"] }],
  /*
    SNS シェア（M12。03-features.md 7章）。結果カードの数値を、本人の受験の記録（Attempt）から取り、
    連続学習日数（UserStats）と受験日（UserSettings）を読む。書けるのはカード（ShareCard）だけ。
    問題・正解・解答の記録は読めない（カードには要らないため）
  */
  [
    backend.createShareCard,
    { read: ["TABLE_ATTEMPT", "TABLE_USER_STATS", "TABLE_USER_SETTINGS"], write: ["TABLE_SHARE_CARD"] },
  ],
  /*
    AWS AI プラクティショナー（MX-7 後半）。問題・正解・回の組は Lambda に同梱しているので、問題のテーブルは読まない。
    基本情報の表（ExamSession・Attempt・AnswerHistory など）には触れない。
    書けるのは AWS AI の表だけで、submitAifAttempt の UserStats は連続学習日数の更新のため（試験をまたいで1つ）。
    getAifMyStats は、受験の記録と連続学習日数を読むだけ（索引への Query は下で付ける）。
    2026-11-30 から、マイページの「1問ずつの記録」のために、本人の解答の記録（AifAnswerHistory）も読む（書かない）
  */
  [backend.startAifSession, { read: [], write: ["TABLE_AIF_SESSION"] }],
  [backend.saveAifSession, { read: [], write: ["TABLE_AIF_SESSION"] }],
  [
    backend.submitAifAttempt,
    { read: [], write: ["TABLE_AIF_SESSION", "TABLE_AIF_ATTEMPT", "TABLE_AIF_ANSWER_HISTORY", "TABLE_USER_STATS"] },
  ],
  [backend.getAifMyStats, { read: ["TABLE_AIF_ATTEMPT", "TABLE_USER_STATS", "TABLE_AIF_ANSWER_HISTORY"], write: [] }],
  /*
    AWS AI の続きから再開・見直し・1問ずつ（2026-11-29）。どれも本人の記録を読むだけ（索引への Query は下で付ける）。
    書くのは1問ずつの採点（submitAifSingle）だけで、書けるのは解答の記録と連続学習日数だけ
  */
  [backend.getAifResume, { read: ["TABLE_AIF_SESSION"], write: [] }],
  [backend.getAifReview, { read: ["TABLE_AIF_ATTEMPT", "TABLE_AIF_ANSWER_HISTORY"], write: [] }],
  [backend.getAifSingle, { read: ["TABLE_AIF_ANSWER_HISTORY"], write: [] }],
  [backend.submitAifSingle, { read: [], write: ["TABLE_AIF_ANSWER_HISTORY", "TABLE_USER_STATS"] }],
  /*
    AWS 認定 CLF・SAA（AWS-7。2026-12-02）。AWS AI の8つと同じ分け方で、使うのは Cert* の表だけ。
    問題・正解・回の組は Lambda に同梱しているので、問題のテーブルは読まない。基本情報・AWS AI の表には触れない。
    UserStats は連続学習日数の更新・表示のため（試験をまたいで1つ）。索引への Query は下で付ける
  */
  [backend.startCertSession, { read: [], write: ["TABLE_CERT_SESSION"] }],
  [backend.saveCertSession, { read: [], write: ["TABLE_CERT_SESSION"] }],
  [
    backend.submitCertAttempt,
    { read: [], write: ["TABLE_CERT_SESSION", "TABLE_CERT_ATTEMPT", "TABLE_CERT_ANSWER_HISTORY", "TABLE_USER_STATS"] },
  ],
  [backend.getCertResume, { read: ["TABLE_CERT_SESSION"], write: [] }],
  [backend.getCertReview, { read: ["TABLE_CERT_ATTEMPT", "TABLE_CERT_ANSWER_HISTORY"], write: [] }],
  [backend.getCertSingle, { read: ["TABLE_CERT_ANSWER_HISTORY"], write: [] }],
  [backend.submitCertSingle, { read: [], write: ["TABLE_CERT_ANSWER_HISTORY", "TABLE_USER_STATS"] }],
  [backend.getCertMyStats, { read: ["TABLE_CERT_ATTEMPT", "TABLE_USER_STATS", "TABLE_CERT_ANSWER_HISTORY"], write: [] }],
  /*
    入口のマイページ（2026-11-29。10-multi-exam.md 9-11）。基本情報と AWS AI の本人の記録・連続学習日数を読むだけで、何も書かない。
    基本情報の問題（Question）は細かい分野を出すため、セット（ExamSet）は「まだ受けていない模擬試験」を選ぶために読む。
    正解・解説（QuestionKey）は読めない。索引への Query は下で付ける（AnswerHistory の分は ACCESS から自動で付く）
  */
  [
    backend.getPortalOverview,
    {
      read: [
        "TABLE_ATTEMPT",
        "TABLE_ANSWER_HISTORY",
        "TABLE_QUESTION",
        "TABLE_EXAM_SET",
        "TABLE_USER_STATS",
        "TABLE_AIF_ATTEMPT",
        "TABLE_AIF_ANSWER_HISTORY",
        // AWS 認定 CLF・SAA の記録（AWS-7）
        "TABLE_CERT_ATTEMPT",
        "TABLE_CERT_ANSWER_HISTORY",
      ],
      write: [],
    },
  ],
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
        "TABLE_STUDY_DIARY", // 学習日記（M15）
        // AWS AI プラクティショナーの記録（MX-7 後半）
        "TABLE_AIF_SESSION",
        "TABLE_AIF_ATTEMPT",
        "TABLE_AIF_ANSWER_HISTORY",
        // AWS 認定 CLF・SAA の記録（AWS-7）
        "TABLE_CERT_SESSION",
        "TABLE_CERT_ATTEMPT",
        "TABLE_CERT_ANSWER_HISTORY",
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
  ■ 管理者へのメールなどに書く、このサイトの URL（環境変数 APP_ORIGINS）
      sandbox  … 手元の開発サーバー（http://localhost:3000）
      ブランチ … Amplify Hosting の URL（https://<ブランチ名>.<アプリID>.amplifyapp.com）
      main     … 上に加えて、独自ドメイン（M7。shared/brand.ts の SITE_ORIGIN）を先頭に置く
    使うのは先頭のものです。本番では、独自ドメインのリンクを使いたいので、main では独自ドメインを先頭にします。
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
for (const fn of [backend.createReport, backend.snsDailyPost]) {
  fn.addEnvironment("APP_ORIGINS", appOrigins.join(","));
}

/*
  ■ 入口のマイページの「次にやること」のリンクの先（環境変数 FE_ORIGIN・AIF_ORIGIN。2026-11-29）
    getPortalOverview は、基本情報・AWS AI のサイトのページへの絶対 URL を返します。
    sandbox や dev で試すときに本番のサイトへ飛んでしまうと、ログインも記録も別の環境のものになり、確かめられないので、
    環境ごとに開くサイトを変えます。
      sandbox … 手元の開発サーバー（基本情報 http://localhost:3000、AWS AI http://localhost:3001。各 package.json の dev）
      dev     … dev ブランチのサブドメイン（dev-fe・dev-aif.study-shiken.com。9-11 でログインの共有を試すため）
      それ以外（main など）… 渡さない。Lambda の中の既定の値（本番の URL）を使う
*/
const portalLinkOrigins =
  backendType === "sandbox"
    ? {
        FE_ORIGIN: "http://localhost:3000",
        AIF_ORIGIN: "http://localhost:3001",
        // AWS 認定 CLF・SAA（AWS-7。docs/spec/13-aws-clf-saa.md 3-1 の手元の開発サーバー）
        CLF_ORIGIN: "http://localhost:3005",
        SAA_ORIGIN: "http://localhost:3006",
      }
    : backendType === "branch" && backendName === "dev"
      ? {
          FE_ORIGIN: "https://dev-fe.study-shiken.com",
          AIF_ORIGIN: "https://dev-aif.study-shiken.com",
          CLF_ORIGIN: "https://dev-clf.study-shiken.com",
          SAA_ORIGIN: "https://dev-saa.study-shiken.com",
        }
      : null;
if (portalLinkOrigins) {
  for (const [name, value] of Object.entries(portalLinkOrigins)) backend.getPortalOverview.addEnvironment(name, value);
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

/*
  ■ SES でメールを送る権限
    誤り報告の管理者への通知（M10）と、X への自動投稿が失敗したときの開発者への通知（M1.5）の2つに付けます。
    付けるのは、メールを送る操作（SendEmail）だけです。SES のサンドボックス（本番利用の申請前）では、
    送信元と送り先の両方が「検証済みの ID」である必要があり、その両方に権限が要るので、
    このアカウント・リージョンの ID（identity/*）を対象にしています。
    また、SES に「既定の設定セット」（configuration set ＝ 送信の記録などの設定のまとまり。
    コンソールで SES を始めたときに自動で作られることがある）があると、それに対する権限も必要なので、
    設定セット（configuration-set/*）も対象にしています（操作は送信だけ。2026-11-09 開発者の了承済み）
*/
for (const fn of [backend.createReport, backend.snsDailyPost]) {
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
  ■ マイページ（M9）の索引（GSI）を使った検索の権限
    getMyStats は「本人の受験を新しい順に」（Attempt の userId＋submittedAt の索引）、
    getReview は「その受験の1問ごとの記録」（AnswerHistory の attemptId の索引）を検索します。
    AnswerHistory の userId の索引（下の HISTORY_INDEX_ARN）は、getMyStats も使います（ACCESS から自動で付く）。
*/
const ATTEMPT_BY_USER_INDEX_ARN = `${tables.Attempt.tableArn}/index/attemptsByUserIdAndSubmittedAt`;
const HISTORY_BY_ATTEMPT_INDEX_ARN = `${tables.AnswerHistory.tableArn}/index/answerHistoriesByAttemptId`;
backend.getMyStats.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ["dynamodb:Query"], resources: [ATTEMPT_BY_USER_INDEX_ARN] }),
);
backend.getReview.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ["dynamodb:Query"], resources: [HISTORY_BY_ATTEMPT_INDEX_ARN] }),
);
/*
  AWS AI のマイページ（MX-7 後半）は「本人の受験を新しい順に」を、AifAttempt の userId＋submittedAt の索引で検索する。
  2026-11-30 から、「1問ずつの記録」のために、本人の解答の記録も AifAnswerHistory の userId の索引で検索する。
  この2つの索引への Query だけを許可する（最小権限の原則）。
  索引の名前は、退会の一覧（shared/account-deletion.ts の USER_ID_INDEX）と同じものを使う
*/
backend.getAifMyStats.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ["dynamodb:Query"],
    resources: [
      `${tables.AifAttempt.tableArn}/index/${USER_ID_INDEX.AifAttempt}`,
      `${tables.AifAnswerHistory.tableArn}/index/${USER_ID_INDEX.AifAnswerHistory}`,
    ],
  }),
);
/*
  AWS AI の続きから再開（本人のセッションを userId の索引で）・見直し（その受験の記録を attemptId の索引で）・
  1問ずつ（本人の解答の記録を userId の索引で）。それぞれ、使う1つの索引への Query だけを許可する（最小権限の原則）
*/
const aifIndexQuery: [typeof backend.getAifResume, string][] = [
  [backend.getAifResume, `${tables.AifSession.tableArn}/index/${USER_ID_INDEX.AifSession}`],
  [backend.getAifReview, `${tables.AifAnswerHistory.tableArn}/index/aifAnswerHistoriesByAttemptId`],
  [backend.getAifSingle, `${tables.AifAnswerHistory.tableArn}/index/${USER_ID_INDEX.AifAnswerHistory}`],
];
for (const [fn, arn] of aifIndexQuery) {
  fn.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ["dynamodb:Query"], resources: [arn] }));
}
/*
  AWS 認定 CLF・SAA（AWS-7）も、AWS AI と同じ考え方で、それぞれが使う索引への Query だけを許可する（最小権限の原則）。
    続きから再開 … 本人のセッション（CertSession の userId の索引）
    見直し       … その受験の記録（CertAnswerHistory の attemptId の索引）
    1問ずつ      … 本人の解答の記録（CertAnswerHistory の userId の索引）
    マイページ   … 本人の受験（CertAttempt の userId＋submittedAt の索引）と、本人の解答の記録
  索引の名前は、Lambda が検索に使うのと同じ値（shared/account-deletion.ts）から作る
*/
const CERT_SESSION_BY_USER_ARN = `${tables.CertSession.tableArn}/index/${USER_ID_INDEX.CertSession}`;
const CERT_ATTEMPT_BY_USER_ARN = `${tables.CertAttempt.tableArn}/index/${USER_ID_INDEX.CertAttempt}`;
const CERT_HISTORY_BY_USER_ARN = `${tables.CertAnswerHistory.tableArn}/index/${USER_ID_INDEX.CertAnswerHistory}`;
const CERT_HISTORY_BY_ATTEMPT_ARN = `${tables.CertAnswerHistory.tableArn}/index/${CERT_HISTORY_BY_ATTEMPT_INDEX}`;
const certIndexQuery: [typeof backend.getCertResume, string[]][] = [
  [backend.getCertResume, [CERT_SESSION_BY_USER_ARN]],
  [backend.getCertReview, [CERT_HISTORY_BY_ATTEMPT_ARN]],
  [backend.getCertSingle, [CERT_HISTORY_BY_USER_ARN]],
  [backend.getCertMyStats, [CERT_ATTEMPT_BY_USER_ARN, CERT_HISTORY_BY_USER_ARN]],
];
for (const [fn, arns] of certIndexQuery) {
  fn.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ["dynamodb:Query"], resources: arns }));
}
/*
  入口のマイページ（getPortalOverview）は、本人の基本情報の受験（Attempt の userId＋submittedAt の索引）と、
  AWS AI の受験・解答の記録（AifAttempt・AifAnswerHistory の userId の索引）を検索する。使う3つの索引への Query だけを許可する。
  基本情報の解答の記録（AnswerHistory）の索引は、下のくり返しで ACCESS から自動で付く
*/
backend.getPortalOverview.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ["dynamodb:Query"],
    resources: [
      ATTEMPT_BY_USER_INDEX_ARN,
      `${tables.AifAttempt.tableArn}/index/${USER_ID_INDEX.AifAttempt}`,
      `${tables.AifAnswerHistory.tableArn}/index/${USER_ID_INDEX.AifAnswerHistory}`,
      // AWS 認定 CLF・SAA の受験・解答の記録（AWS-7）
      CERT_ATTEMPT_BY_USER_ARN,
      CERT_HISTORY_BY_USER_ARN,
    ],
  }),
);

/*
  ■ 学習日記（M15）の索引（GSI）を使った検索の権限
    getStudyDiary は「本人の日記の1か月分」を、StudyDiary の userId＋date の索引で検索します。
    grantReadData では索引への Query が付かない（下の AnswerHistory の説明と同じ理由）ので、この索引への Query だけを許可します。
    索引の名前は、Lambda が検索に使うのと同じ一覧（shared/account-deletion.ts の USER_ID_INDEX）から取ります。
    deleteAccount の分は、下の「退会」のところで、同じ一覧から自動で付きます。
*/
const DIARY_BY_USER_INDEX_ARN = `${tables.StudyDiary.tableArn}/index/${USER_ID_INDEX.StudyDiary}`;
backend.getStudyDiary.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ["dynamodb:Query"], resources: [DIARY_BY_USER_INDEX_ARN] }),
);

/*
  ■ AnswerHistory の索引（GSI）を使った検索の権限（M3）
    1問ずつモード・解き直しでは、「その人の解答の記録」を、userId の索引（GSI）で検索します。
    ところが、Amplify のテーブルに grantReadData を付けても、索引への検索（Query）の権限は付きません
    （索引は「テーブル名/index/索引名」という別の場所として扱われるため）。
    そこで、AnswerHistory を読む関数にだけ、この1つの索引への Query だけを許可します（最小権限の原則）。
    索引の名前は amplify/functions/_lib/db.ts の HISTORY_BY_USER_INDEX と同じです。
*/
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
const userPool = backend.auth.resources.userPool;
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
  ■ シェアのカード（ShareCard）の自動削除：DynamoDB の TTL（M12。02-data-model.md 2-1）
    TTL（Time To Live）＝ 項目の決まった値（ここでは ttl。1970年からの秒数）の時刻を過ぎたら、
    DynamoDB が自動で消してくれるしくみ。消すための処理を自分で動かさなくてよく、消すのに料金もかからない。
    カードは作って（上書きして）から90日で消えるように、createShareCard が ttl を入れる。
    消えるのは時刻を過ぎてから数日以内で、すぐではない（画面で期限を確かめる必要は今はない）。
    書き方は Amplify Gen 2 の公式ドキュメント（上の PITR と同じページ）のとおり。どの環境でも有効にする。
*/
backend.data.resources.cfnResources.amplifyDynamoDbTables.ShareCard.timeToLiveAttribute = {
  attributeName: "ttl",
  enabled: true,
};

/*
  投入スクリプト（scripts/seed.ts）と、sandbox の結合テスト（tests/integration）がテーブル名を知れるように、
  amplify_outputs.json に出力します。
*/
backend.addOutput({
  custom: {
    /*
      このバックエンドが sandbox（開発者ごとの開発環境）か、branch（Amplify Hosting のブランチ環境＝本番など）か。
      "amplify-backend-type" は、Amplify がデプロイのときに入れる設定値です。
      テスト用にデータを書き換えるスクリプトは、これが "sandbox" のときだけ動くようにしています（本番の利用者の
      データを誤って書き換えないため）。
    */
    backendType,
    /*
      ブランチの名前（branch のとき。例："dev"、"main"）。sandbox のときは sandbox の名前が入る。
      "amplify-backend-name" も、Amplify がデプロイのときに入れる設定値です。
      投入スクリプトが「dev に入れるつもりで本番（main）に入れてしまう」取り違えを防ぐのに使います。
    */
    branchName: backendName,
    tables: {
      Question: tables.Question.tableName,
      QuestionKey: tables.QuestionKey.tableName,
      ExamSet: tables.ExamSet.tableName,
      Entitlement: tables.Entitlement.tableName,
      // 認可のテスト（tests/integration）で、締め切りを過ぎた状態を作るために使う（sandbox のみ）
      ExamSession: tables.ExamSession.tableName,
      AnswerHistory: tables.AnswerHistory.tableName,
      // 退会のテストで、古い有料プランの記録も消えることを確かめるために使う
      PassPurchase: tables.PassPurchase.tableName,
      // 退会のテスト（M6）で、本人のデータが消えた・誤り報告が本人と結びつかなくなったことを確かめるために使う
      Attempt: tables.Attempt.tableName,
      UserSettings: tables.UserSettings.tableName,
      UserStats: tables.UserStats.tableName,
      Report: tables.Report.tableName,
      Rating: tables.Rating.tableName,
      // 学習日記（M15）の結合テストで、テストの前後に日記を消す・本人以外の分が読めないことを確かめるために使う
      StudyDiary: tables.StudyDiary.tableName,
      // SNS シェア（M12）の結合テストで、カードの中身（userId がない・ttl がある）を確かめ、後片付けするために使う
      ShareCard: tables.ShareCard.tableName,
      // AWS AI（MX-7 後半）の結合テストで、締め切りを過ぎた状態を作る・記録を確かめる・退会で消えたことを確かめるために使う
      AifSession: tables.AifSession.tableName,
      AifAttempt: tables.AifAttempt.tableName,
      AifAnswerHistory: tables.AifAnswerHistory.tableName,
      // AWS 認定 CLF・SAA（AWS-7）の結合テストで、締め切りを過ぎた状態を作る・記録を確かめる・退会で消えたことを確かめるために使う
      CertSession: tables.CertSession.tableName,
      CertAttempt: tables.CertAttempt.tableName,
      CertAnswerHistory: tables.CertAnswerHistory.tableName,
    },
  },
});
