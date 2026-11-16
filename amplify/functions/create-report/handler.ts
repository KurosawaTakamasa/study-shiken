/*
  ================================================================
  Lambda createReport：問題の誤り報告を受け付ける（M10。ログインした人）
  ================================================================
  docs/spec/03-features.md 5章。
  だれが呼べるか：ログインしている人（いたずらの大量投稿を減らすため、ゲストは使えない）
  受け取るもの：問題ID、報告の種類（shared/feedback.ts の REPORT_CATEGORIES）、コメント（500文字まで。省略できる）
  返すもの：{ id（報告ID）, createdAt }

  手順：
    1. ログインしているかを確かめる（画面でフォームを隠すだけにしない）
    2. 中身を確かめる（種類・文字数）。問題がプールにあるかも確かめる
    3. 連続投稿の制限（1分に1件、1日10件まで）を確かめ、UserStats に「最後に報告した時刻・今日の件数」を書く
    4. Report に保存する（状態は open ＝ 未対応）
    5. 管理者にメールで知らせる（SES）

  ■ 3 の「条件つきの書き込み」
    制限の判定は「今の値を読む → 判定 → 新しい値を書く」の順に行います。ところが、同じ人が2つのタブから
    ほぼ同時に送ると、両方が「まだ送っていない」と読んでしまい、制限をすり抜けるおそれがあります。
    そこで、書くときに「読んだときと lastReportAt が同じなら書く」という条件（ConditionExpression）を付けます。
    先に書いたほうだけが成功し、後のほうは条件に合わず失敗するので、制限を超えることはありません。
    （このように「読んだ値が変わっていないときだけ書く」やり方を、楽観的ロックと呼びます）

  ■ 5 のメールが送れなかったとき
    報告そのものは保存できているので、利用者にはエラーにせず「受け付けました」と返します。
    メールは管理者向けのお知らせにすぎず、送れなくても報告は管理画面で見られるためです。
    送れなかったことはログ（console.warn）に残します。
*/

import { randomUUID } from "node:crypto";

import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { decideReportLimit, reportMail, validateReport, type ReportLimitState } from "../../../shared/feedback";
import type { Schema } from "../../data/resource";
import { ddb, putModelItem, questionExists, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

const ses = new SESv2Client({});

/** 連続投稿の制限に使う値を、本人の UserStats から読む（まだなければ null） */
async function readLimitState(sub: string): Promise<ReportLimitState | null> {
  const res = await ddb.send(
    new GetCommand({
      TableName: tableName("TABLE_USER_STATS"),
      Key: { id: sub },
      ProjectionExpression: "lastReportAt, reportDay, reportCount",
    }),
  );
  return (res.Item as ReportLimitState | undefined) ?? null;
}

/**
 * 制限に使う値を書く。読んだときから lastReportAt が変わっていないときだけ書く（上の「条件つきの書き込み」）。
 * UserStats がまだなければ作る（Amplify が前提にする createdAt・__typename も付ける）。
 *
 * @param sub 本人の sub
 * @param prevLastReportAt 読んだときの lastReportAt（なければ null）
 * @param next 書く値
 * @returns 書けたら true、ほかの報告と同時になって書けなかったら false
 */
async function writeLimitState(
  sub: string,
  prevLastReportAt: string | null,
  next: { lastReportAt: string; reportDay: string; reportCount: number },
): Promise<boolean> {
  const now = new Date().toISOString();
  try {
    await ddb.send(
      new UpdateCommand({
        TableName: tableName("TABLE_USER_STATS"),
        Key: { id: sub },
        UpdateExpression:
          "SET userId = :sub, lastReportAt = :last, reportDay = :day, reportCount = :count, " +
          "updatedAt = :now, createdAt = if_not_exists(createdAt, :now), #t = :typename",
        // まだ報告したことがなければ「lastReportAt がない」、あれば「読んだときと同じ」を条件にする
        ConditionExpression: prevLastReportAt === null ? "attribute_not_exists(lastReportAt)" : "lastReportAt = :prev",
        // __typename は名前の先頭が _ なので、そのまま書けない。#t という別名を付けて書く
        ExpressionAttributeNames: { "#t": "__typename" },
        ExpressionAttributeValues: {
          ":sub": sub,
          ":last": next.lastReportAt,
          ":day": next.reportDay,
          ":count": next.reportCount,
          ":now": now,
          ":typename": "UserStats",
          ...(prevLastReportAt === null ? {} : { ":prev": prevLastReportAt }),
        },
      }),
    );
    return true;
  } catch (e) {
    // ConditionalCheckFailedException ＝ 条件に合わなかった（ほかの報告が先に書いた）
    if ((e as { name?: string }).name === "ConditionalCheckFailedException") return false;
    throw e;
  }
}

/**
 * 管理者にメールで知らせる。送れなくても例外は投げない（ファイル先頭の説明「5 のメール」）。
 * ログには報告ID だけを出す（コメントや利用者の情報は出さない）。
 */
async function notifyAdmin(report: Parameters<typeof reportMail>[0]): Promise<void> {
  const from = process.env.NOTICE_FROM_EMAIL;
  const to = process.env.ADMIN_NOTICE_EMAIL;
  if (!from || !to) {
    console.warn(`通知メールの設定がないため、送りませんでした（報告 ${report.id}）`);
    return;
  }
  const origin = (process.env.APP_ORIGINS ?? "").split(",")[0];
  const mail = reportMail(report, `${origin}/admin/reports`);
  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: mail.subject, Charset: "UTF-8" },
            // テキストのメールにする（HTML にしない理由は shared/feedback.ts の reportMail）
            Body: { Text: { Data: mail.body, Charset: "UTF-8" } },
          },
        },
      }),
    );
  } catch (e) {
    console.warn(`通知メールを送れませんでした（報告 ${report.id}）：${(e as Error).message}`);
  }
}

export const handler: Schema["createReport"]["functionHandler"] = async (event) => {
  // 1. ログインしているか（だれの報告かは、引数ではなくログイン情報の sub で決める）
  const sub = requireSub(event.identity);

  // 2. 中身の確認
  const { questionId } = event.arguments;
  const { category, comment } = validateReport(event.arguments.category, event.arguments.comment);
  if (!(await questionExists(questionId))) throw new Error("問題が見つかりません");

  // 3. 連続投稿の制限
  const state = await readLimitState(sub);
  const now = new Date();
  const decision = decideReportLimit(state, now);
  if (!decision.ok) throw new Error(decision.message);
  const written = await writeLimitState(sub, state?.lastReportAt ?? null, decision.next);
  if (!written) throw new Error("続けて報告するときは、1分ほど時間をおいてください");

  // 4. 保存
  const id = randomUUID();
  const createdAt = now.toISOString();
  await putModelItem(tableName("TABLE_REPORT"), "Report", {
    id,
    userId: sub,
    questionId,
    category,
    comment,
    status: "open",
    createdAt,
  });
  console.log(`誤り報告を受け付けました（報告 ${id}、問題 ${questionId}、種類 ${category}）`);

  // 5. 管理者へのお知らせ
  await notifyAdmin({ id, questionId, category, comment });

  return { id, createdAt };
};
