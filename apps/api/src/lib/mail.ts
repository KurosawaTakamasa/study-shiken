/*
  ================================================================
  メールを送る（Cloudflare 移行の CF-3）
  ================================================================
  確認コード（登録・パスワードの再設定・メールアドレスの変更）のメールを送ります。
  計画書の D4（Q1）のとおり、移す間も Amazon SES で送ります（Cloudflare のメール送信が正式になってから替える）。

  ■ 送り方を差しかえられる形
    Mailer は「メールを1通送る関数」の型です。どれを使うかは env.MAIL_MODE で決めます（src/auth/index.ts）。
      ses     … 本番・dev。SES の API（v2 の SendEmail）を、AWS の署名（SigV4）を付けて fetch で呼ぶ。
                署名の計算は aws4fetch（Workers で動く、小さな AWS の署名の道具）に任せる
      log     … 手元の開発（cf dev）だけ。送らずに、Worker のログに件名と宛先と本文を出す
                （手元で確認コードを見て、登録の流れを試すため。本番・dev では使わない）
    テストでは、送ったメールを配列にためる Mailer を渡して、届いたコードを読みます。

  ■ 秘密の値
    SES を呼ぶための AWS の鍵（SES_ACCESS_KEY_ID・SES_SECRET_ACCESS_KEY）は、Worker の secret に入れます。
    コードにもログにも書きません（CLAUDE.md ルール3）。鍵を作るのと値を入れるのは CF-7 で、開発者の手作業です。
*/

import { AwsClient } from "aws4fetch";

import { CONTACT_EMAIL, NOREPLY_EMAIL, SITE_NAME } from "../../../fe/shared/brand";

/** 1通のメール */
export type Mail = { to: string; subject: string; text: string };

/** メールを1通送る関数 */
export type Mailer = (mail: Mail) => Promise<void>;

/** 確認コードの使いみち（Better Auth の emailOTP の type と同じ） */
export type OtpPurpose = "email-verification" | "forget-password" | "change-email" | "sign-in";

/**
 * 確認コードのメールの件名と本文を作る。
 * 今の Cognito のメール（apps/fe/amplify/auth/resource.ts）の文面に、使いみちごとの1文を足したものです。
 *
 * @param otp 6けたの確認コード
 * @param purpose 使いみち
 */
export function otpMail(to: string, otp: string, purpose: OtpPurpose): Mail {
  const lead: Record<OtpPurpose, string> = {
    "email-verification": "メールアドレスの確認コードをお送りします。",
    "change-email": "新しいメールアドレスの確認コードをお送りします。",
    "forget-password": "パスワードの再設定のための確認コードをお送りします。",
    "sign-in": "ログインのための確認コードをお送りします。",
  };
  return {
    to,
    subject: `【${SITE_NAME}】確認コードのお知らせ`,
    text:
      `${SITE_NAME}の${lead[purpose]}\n確認コード：${otp}\n\n` +
      "画面で、このコードを入力してください。コードの有効期限は10分です。\n" +
      "お心当たりがない場合は、このメールを破棄してください。\n" +
      `このメールには返信できません。お問い合わせは ${CONTACT_EMAIL} までお願いいたします。`,
  };
}

/**
 * SES（v2 の SendEmail）で送る Mailer を作る。
 *
 * @param accessKeyId・secretAccessKey SES で送るだけの権限を持つ AWS の鍵（secret から渡す）
 * @param region SES のリージョン（今の送信元のドメインを確かめてある ap-northeast-1）
 */
export function sesMailer(accessKeyId: string, secretAccessKey: string, region = "ap-northeast-1"): Mailer {
  const aws = new AwsClient({ accessKeyId, secretAccessKey, service: "ses", region });
  return async ({ to, subject, text }) => {
    const res = await aws.fetch(`https://email.${region}.amazonaws.com/v2/email/outbound-emails`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        FromEmailAddress: `${SITE_NAME} <${NOREPLY_EMAIL}>`,
        ReplyToAddresses: [CONTACT_EMAIL],
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: "UTF-8" },
            Body: { Text: { Data: text, Charset: "UTF-8" } },
          },
        },
      }),
    });
    // 失敗の中身には宛先などが入ることがあるので、ログには状態番号だけを出す
    if (!res.ok) {
      // 断られた理由の種類（例：AccessDeniedException・InvalidClientTokenId）。鍵の値やメールアドレスは入らない
      const type = res.headers.get("x-amzn-errortype")?.split(":")[0] ?? "";
      throw new Error(`メールを送れませんでした（SES の状態番号 ${res.status} ${type}）`);
    }
  };
}

/** 手元の開発だけで使う Mailer（送らずにログに出す。ファイル先頭の説明） */
export const logMailer: Mailer = async ({ to, subject, text }) => {
  console.log(`[手元の開発：メールは送らずに表示します] 宛先：${to}\n件名：${subject}\n${text}`);
};
