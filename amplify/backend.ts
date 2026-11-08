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

import { auth } from "./auth/resource";
import { data } from "./data/resource";
import { getSet } from "./functions/get-set/resource";
import { saveSession } from "./functions/save-session/resource";
import { startSession } from "./functions/start-session/resource";
import { submitAttempt } from "./functions/submit-attempt/resource";
import { submitGuestAttempt } from "./functions/submit-guest-attempt/resource";

const backend = defineBackend({
  auth,
  data,
  getSet,
  startSession,
  saveSession,
  submitAttempt,
  submitGuestAttempt,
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
    backendType: String(backend.stack.node.tryGetContext("amplify-backend-type") ?? "unknown"),
    tables: {
      Question: tables.Question.tableName,
      QuestionKey: tables.QuestionKey.tableName,
      ExamSet: tables.ExamSet.tableName,
      Entitlement: tables.Entitlement.tableName,
      // 認可のテスト（tests/integration）で、締め切りを過ぎた状態を作るために使う（sandbox のみ）
      ExamSession: tables.ExamSession.tableName,
    },
  },
});
