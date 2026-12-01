/*
  ================================================================
  Lambda deleteAccount：退会（本人のアカウントと、本人のデータを消す）── docs/spec/05-operations.md 5章
  ================================================================
  だれが呼べるか：ログインしている人（本人の分だけ）
  受け取るもの：なし
  返すもの：{ deleted: true, deletedCounts, anonymizedReports }
            （shared/account-deletion.ts の DeleteAccountResult。画面は戻り値を使わない）

  ■ だれのデータを消すか（セキュリティ）
    消す相手は、AppSync が入れる event.identity の sub（ログイン情報）だけで決めます。
    画面から userId を受け取ると、他人の ID を送って、その人のアカウントを消す悪用ができてしまうためです。

  ■ 手順と、その順番の理由
    1. DynamoDB の本人のデータを消す（誤り報告 Report だけは消さずに、本人と結びつかないようにする）
    2. もう一度だけ、本人のデータが残っていないか読み直して、残っていれば消す
    3. 最後に Cognito（ログインのしくみ）のユーザーを消す

    - 2 をするのは、DynamoDB の索引（GSI）の読み取りは少し遅れて反映されることがあり（結果整合性）、
      1 で探したときに、書かれた直後の項目が見つからないことがあるからです。
      また、1 の間に別のタブで受験の記録などが書かれることもあります。
    - 3 を最後にするのは、Cognito のユーザーを消すと、もうログインできず、この API を呼び直せなくなるためです。

  ■ 学習日記（StudyDiary。M15）
    日記は本人だけが見るもので、メモには個人的なことも書かれうるので、退会のときにすべて消します。
    日記の「その日に解いた問題の数」は日記に写さず AnswerHistory から求めているので、AnswerHistory を消せば一緒に消えます。

  ■ 有料プランのデータ（Entitlement・PassPurchase）
    有料プランは 2026-11-16 にやめましたが、それより前の記録が残っている人もいるので、退会のときには一緒に消します。
    以前は、ここで Stripe の月額プランの解約もしていました（その版はブランチ paid-version に残しています）。

  ■ 途中で失敗したとき（冪等性）
    冪等（べきとう）＝ 同じ操作を何回くり返しても、1回やったのと同じ結果になる性質。
    どの手順も「もう終わっていたら何もしない（成功として次へ進む）」ように作っているので、
    途中で失敗しても、本人がもう一度「退会する」を押せば、残りの手順だけが進みます。
    失敗したときは、どこまで終わったかを console.error（CloudWatch Logs に残るログ）に書いてから、エラーにします。
    画面には、手順名などの内部の情報を入れない、やさしいメッセージだけを返します。
*/

import { AdminDeleteUserCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { DeleteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import {
  DELETE_ACCOUNT_FAILED_MESSAGE,
  DELETED_USER_ID,
  toKebabCase,
  type DeleteAccountResult,
  type UserIdIndexModel,
} from "../../../shared/account-deletion";
import type { Schema } from "../../data/resource";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { deleteAllByUser, listIdsByUser } from "../_lib/user-data-db";

/** Cognito を操作する道具（関数の外で1回だけ作る。_lib/db.ts の ddb と同じ考え方） */
const cognito = new CognitoIdentityProviderClient({});

/**
 * 本人の誤り報告（Report）を、本人と結びつかないようにする（消さずに、userId を DELETED_USER_ID にする）。
 * 仕様（05-operations.md 5章）の「Report の内容を問題の修正に使いたい場合は、userId を消して内容だけ残す」に従います。
 * userId は必須の項目なので空にできず、だれの sub とも重ならない "deleted" に置き換えます（shared/account-deletion.ts）。
 * 条件「userId がまだ本人」を付けているのは、検索してから書き換えるまでの間に変わった項目を、誤って書き換えないためです。
 *
 * @param sub 本人の sub
 * @returns 書き換えた件数
 */
async function anonymizeReports(sub: string): Promise<number> {
  const table = tableName("TABLE_REPORT");
  const ids = await listIdsByUser(table, "Report", sub);
  const now = new Date().toISOString();
  let count = 0;
  for (const id of ids) {
    try {
      await ddb.send(
        new UpdateCommand({
          TableName: table,
          Key: { id },
          UpdateExpression: "SET userId = :deleted, updatedAt = :now",
          ConditionExpression: "userId = :sub",
          ExpressionAttributeValues: { ":deleted": DELETED_USER_ID, ":now": now, ":sub": sub },
        }),
      );
      count++;
    } catch (e) {
      // 条件に合わない＝もう本人のものではない。書き換える必要がないので飛ばす
      if ((e as { name?: string }).name === "ConditionalCheckFailedException") continue;
      throw e;
    }
  }
  return count;
}

/**
 * id ＝ sub の「1人1件」の項目を消す（ないときに消してもエラーにならない）
 *
 * @param envName テーブル名の入った環境変数の名前（例："TABLE_USER_SETTINGS"）
 * @param sub 本人の sub
 * @returns 消したなら 1、もともとなかったなら 0
 */
async function deleteOwnSingleton(envName: string, sub: string): Promise<number> {
  const res = await ddb.send(
    new DeleteCommand({ TableName: tableName(envName), Key: { id: sub }, ReturnValues: "ALL_OLD" }),
  );
  // ReturnValues: "ALL_OLD" ＝ 消す前の項目を返してもらう指定。返ってきたら「あったものを消した」
  return res.Attributes ? 1 : 0;
}

/** 何件もありうるもの：userId の索引で探して消す（モデルの名前と、テーブル名の環境変数の名前） */
const BY_INDEX: [model: UserIdIndexModel, env: string][] = [
  ["ExamSession", "TABLE_EXAM_SESSION"],
  ["Attempt", "TABLE_ATTEMPT"],
  ["AnswerHistory", "TABLE_ANSWER_HISTORY"],
  ["Rating", "TABLE_RATING"],
  ["PassPurchase", "TABLE_PASS_PURCHASE"],
  // 学習日記（M15）。1人1日1件なので、何件もありうる（id は "<sub>#<日付>"）
  ["StudyDiary", "TABLE_STUDY_DIARY"],
  // AWS AI プラクティショナーの記録（MX-7 後半。基本情報とは別の表）
  ["AifSession", "TABLE_AIF_SESSION"],
  ["AifAttempt", "TABLE_AIF_ATTEMPT"],
  ["AifAnswerHistory", "TABLE_AIF_ANSWER_HISTORY"],
  // AWS 認定（CLF・SAA）の記録（AWS-7。2026-12-02。AWS AI とは別の表）
  ["CertSession", "TABLE_CERT_SESSION"],
  ["CertAttempt", "TABLE_CERT_ATTEMPT"],
  ["CertAnswerHistory", "TABLE_CERT_ANSWER_HISTORY"],
];

/** 1人1件のもの（id ＝ sub） */
const SINGLETONS: [model: string, env: string][] = [
  ["UserSettings", "TABLE_USER_SETTINGS"],
  ["UserStats", "TABLE_USER_STATS"],
  ["Entitlement", "TABLE_ENTITLEMENT"],
];

/**
 * 退会の入口。手順はファイル先頭の説明のとおり。
 *
 * @param event AppSync から届く情報。event.identity に「呼んだ人」が入っている（引数はない）
 * @returns DeleteAccountResult（削除した件数などの集計）
 * @throws どこかの手順で失敗したとき（ログに進み具合を残す。もう一度呼べば残りが進む）
 */
export const handler: Schema["deleteAccount"]["functionHandler"] = async (event) => {
  // 消す相手は、ログイン情報（sub）だけで決める（画面から届いた値は使わない）
  const sub = requireSub(event.identity);
  /*
    Cognito の AdminDeleteUser には、ユーザー名（username）を渡します。
    AppSync の event.identity.username に入っているので、それを使い、なければ sub を使います
    （このアプリのユーザープールでは、ユーザー名は sub と同じ値です）。
  */
  const identity = event.identity as { username?: unknown } | null | undefined;
  const username = typeof identity?.username === "string" && identity.username ? identity.username : sub;

  // 進み具合（失敗したときのログに使う）。手順名は小文字のケバブケース（例：delete-exam-session）にそろえる
  const done: string[] = [];
  let step = "start";
  const result: DeleteAccountResult = {
    deleted: true,
    deletedCounts: {},
    anonymizedReports: 0,
  };

  /**
   * DynamoDB の本人のデータを消す（手順 1。手順 2 の読み直しでも、同じものをもう一度呼ぶ）。
   * 2回目は、1回目で消し残ったもの・その間に書かれたものだけが見つかって消えます（冪等なので、くり返しても害はない）。
   * 件数は、1回目と2回目の合計にします。
   *
   * @param prefix 手順名の前に付ける言葉（2回目は "sweep-" にして、ログでどちらの回か分かるようにする）
   */
  async function deleteUserData(prefix: string): Promise<void> {
    const add = (model: string, n: number) => {
      result.deletedCounts[model] = (result.deletedCounts[model] ?? 0) + n;
    };
    for (const [model, env] of BY_INDEX) {
      step = `${prefix}delete-${toKebabCase(model)}`;
      add(model, await deleteAllByUser(tableName(env), model, sub));
      done.push(step);
    }

    step = `${prefix}anonymize-report`;
    result.anonymizedReports += await anonymizeReports(sub);
    done.push(step);

    for (const [model, env] of SINGLETONS) {
      step = `${prefix}delete-${toKebabCase(model)}`;
      add(model, await deleteOwnSingleton(env, sub));
      done.push(step);
    }
  }

  try {
    // ---- 1. DynamoDB の本人のデータ ----
    await deleteUserData("");

    // ---- 2. もう一度読み直して、残っていたものを消す（索引の読み取りの遅れ・別のタブでの書き込みのため） ----
    await deleteUserData("sweep-");

    // ---- 3. 最後に Cognito のユーザー（これを消すと、もう呼び直せないので必ず最後） ----
    step = "delete-cognito-user";
    try {
      await cognito.send(new AdminDeleteUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username }));
    } catch (e) {
      // もういない＝前回ここまで終わっていた。成功として扱う
      if ((e as { name?: string }).name !== "UserNotFoundException") throw e;
    }
    done.push(step);
  } catch (e) {
    /*
      どこまで終わったかを残す（問い合わせを受けたときに、どこから続ければよいか分かるように）。
      sub は利用者の ID で、秘密の値ではないので、調べるための手がかりとしてログに残します。
      手順名（failedStep）とエラーの中身はログにだけ残し、画面には内部の情報を入れないメッセージだけを返します。
    */
    console.error("deleteAccount failed", {
      sub,
      failedStep: step,
      done,
      deletedCounts: result.deletedCounts,
      anonymizedReports: result.anonymizedReports,
      error: e instanceof Error ? { name: e.name, message: e.message } : String(e),
    });
    throw new Error(DELETE_ACCOUNT_FAILED_MESSAGE);
  }

  console.log("deleteAccount done", { sub, ...result });
  return result;
};
