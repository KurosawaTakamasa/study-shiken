/*
  ================================================================
  退会（本人のアカウントと、本人の記録を消す）（Cloudflare 移行の CF-3。docs/spec/05-operations.md 5章）
  ================================================================
  今の Lambda deleteAccount（apps/fe/amplify/functions/delete-account/handler.ts）を、D1 に書き直したものです。

  操作：POST /v1/deleteAccount（引数なし。ログインが必要）
  返すもの：{ deleted: true, deletedCounts: { 表の名前: 消した行の数 }, anonymizedReports: 本人と切り離した報告の数 }

  ■ だれのデータを消すか（セキュリティ）
    消す相手は、ログインの印から取り出した ID だけで決めます（画面から userId は受け取らない）。

  ■ 消すもの・残すもの（今と同じ）
    - 記録の表（基本情報・AWS AI・CLF と SAA・学習日記・評価・設定・連続日数・アカウントに保存した共通テストの記録）の本人の行は、すべて消す
    - 誤り報告（Report）は消さずに、userId を "deleted" にして、本人と結びつかないようにする（内容は問題の修正に使う）
    - 最後に、ログインのしくみの利用者（user）を消す。session（ログインの印）と account（パスワードの記録）は、
      表の決まり（on delete cascade ＝ 元の行を消すと、それを指している行も消える）で一緒に消える。
      確認コードの記録（verification）も、メールアドレスの入った名前で消す

  ■ 1回でまとめて行う（D1 の batch）
    今の DynamoDB では、表ごとに順に消していたので、途中で失敗したときのために「もう一度押せば残りが消える」作りにしていました。
    D1 の batch は、すべての文をまとめて1回で実行し、どれかが失敗したら全部を取り消します（トランザクション）。
    そのため、「記録は消えたのにログインは残った」のような、途中の状態になりません。失敗したら何も変わらないので、
    もう一度押せばはじめからやり直せます。
*/

import { Hono } from "hono";

import { DELETED_USER_ID, type DeleteAccountResult } from "../../../fe/shared/account-deletion";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { avatarKey } from "./avatar";
import type { OtpPurpose } from "../lib/mail";

/** 確認コードの使いみち（Better Auth の emailOTP の type） */
const OTP_PURPOSES: OtpPurpose[] = ["email-verification", "forget-password", "change-email", "sign-in"];

export const accountRoutes = new Hono<AppEnv>();

/** 本人の行を消す表（どれも userId の項目を持つ）。表を足したら、ここにも足す（tests/account.test.ts が確かめる） */
export const USER_TABLES = [
  "ExamSession",
  "Attempt",
  "AnswerHistory",
  "UserSettings",
  "UserStats",
  "StudyDiary",
  "Rating",
  "AifSession",
  "AifAttempt",
  "AifAnswerHistory",
  "CertSession",
  "CertAttempt",
  "CertAnswerHistory",
  // 共通テスト（情報Ⅰ・生物）の記録のうち、本人が「アカウントに保存」したもの（G-6。routes/kyotsu.ts）
  "KyotsuRecord",
  "SmeHistory",
  // 入口のマイページの、試験ごとの受験日（2026-12-14。routes/exam-dates.ts）
  "ExamDate",
  // 入口のマイページの、自分のアイコンの画像（2026-12-14。routes/avatar.ts）
  "UserAvatar",
] as const;

accountRoutes.post("/deleteAccount", async (c) => {
  const userId = userIdOf(c);
  const db = c.env.DB;
  const user = await db.prepare('SELECT email FROM "user" WHERE id = ?').bind(userId).first<{ email: string }>();

  // 表の名前は上の決まった一覧からだけ入れる（画面から届いた値を SQL に入れることはない）
  const deletes = USER_TABLES.map((table) => db.prepare(`DELETE FROM ${table} WHERE userId = ?`).bind(userId));
  const anonymize = db
    .prepare("UPDATE Report SET userId = ?, updatedAt = ? WHERE userId = ?")
    .bind(DELETED_USER_ID, nowIso(), userId);
  const auth = [
    /*
      確認コードの記録は、identifier が「<使いみち>-otp-<メールアドレス>」の形（Better Auth の emailOTP の決まり）なので、
      その形の名前をぴったり指定して消す（LIKE の「〜を含む」で探すと、似たアドレスのほかの人の分まで消えるおそれがあるため）
    */
    ...(user
      ? [
          db
            .prepare("DELETE FROM verification WHERE identifier IN (?, ?, ?, ?)")
            .bind(...OTP_PURPOSES.map((p) => `${p}-otp-${user.email}`)),
        ]
      : []),
    db.prepare('DELETE FROM "user" WHERE id = ?').bind(userId),
  ];
  const results = await db.batch([...deletes, anonymize, ...auth]);
  // アイコンの画像は D1 ではなく R2 にあるので、別に消す（2026-12-14。src/routes/avatar.ts。なければ何もしない）
  await c.env.AVATARS.delete(avatarKey(userId));

  const deletedCounts: Record<string, number> = {};
  USER_TABLES.forEach((table, i) => {
    deletedCounts[table] = results[i].meta.changes;
  });
  const result: DeleteAccountResult = {
    deleted: true,
    deletedCounts,
    anonymizedReports: results[USER_TABLES.length].meta.changes,
  };
  return c.json(result);
});
