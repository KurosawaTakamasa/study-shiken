/*
  ================================================================
  3か月パックの期限のお知らせ：だれに、どちらのお知らせを送るか
  ================================================================
  docs/spec/04-billing.md 4-4。毎日9時（Asia/Tokyo）に動く Lambda（passExpiryNotice）が使います。

    soon    … 期限が7日後の人（「もうすぐ期限です。延長するか、月額プランに切り替えられます」）
    expired … 期限が昨日だった人（「期限が切れました」）
    どちらも、月額プランが有効な人には送りません（パックが切れても使い続けられるため）。

  「7日後」「昨日」は、日本の日付（shared/date.ts）で数えます。
  ファイルや DB、メールの送信には触れない純粋な関数なので、pass-notice.test.ts で単体テストしています。
*/

import { APP_NAME, CONTACT_EMAIL, FULL_NAME, SITE_NAME } from "./brand";
import { addDays, jstDate } from "./date";
import { isPremium, type EntitlementLike } from "./entitlement";

/** 期限の何日前にお知らせするか */
export const NOTICE_DAYS_BEFORE = 7;

/** お知らせの種類 */
export type NoticeKind = "soon" | "expired";

/** お知らせを送る相手（Entitlement の id ＝ Cognito の sub） */
export type NoticeTarget = { sub: string; kind: NoticeKind; passExpiresAt: string };

/** 判断に使う、Entitlement の項目 */
export type NoticeEntitlement = { id: string; passExpiresAt?: string | null } & NonNullable<EntitlementLike>;

/**
 * お知らせを送る相手を決める。
 *
 * @param ents すべての Entitlement
 * @param now 今の時刻（Lambda が動いた時刻）
 * @returns 送る相手と、お知らせの種類
 */
export function pickNoticeTargets(ents: readonly NoticeEntitlement[], now: Date): NoticeTarget[] {
  const today = jstDate(now);
  const soonDate = addDays(today, NOTICE_DAYS_BEFORE);
  const yesterday = addDays(today, -1);

  const targets: NoticeTarget[] = [];
  for (const e of ents) {
    if (!e.passExpiresAt) continue;
    // 月額プランが有効な人には送らない（パックの期限を外して、月額だけで有料かどうかを見る）
    if (isPremium({ ...e, passExpiresAt: null }, now)) continue;

    const expiresOn = jstDate(new Date(e.passExpiresAt));
    if (expiresOn === soonDate) targets.push({ sub: e.id, kind: "soon", passExpiresAt: e.passExpiresAt });
    else if (expiresOn === yesterday) targets.push({ sub: e.id, kind: "expired", passExpiresAt: e.passExpiresAt });
  }
  return targets;
}

/**
 * お知らせのメールの件名と本文を作る（画面の文言と同じく、やさしい日本語で、命令口調にしない）。
 *
 * @param kind お知らせの種類
 * @param passExpiresAt パックの期限（ISO 形式）
 * @param pricingUrl 料金ページの URL
 */
export function noticeMail(kind: NoticeKind, passExpiresAt: string, pricingUrl: string): { subject: string; body: string } {
  const [y, m, d] = jstDate(new Date(passExpiresAt)).split("-").map(Number);
  const dateLabel = `${y}年${m}月${d}日`;
  const footer = [
    "",
    "料金プラン：",
    pricingUrl,
    "",
    "このメールは、3か月パックをご購入いただいた方にお送りしています。",
    // 送信元は返信を受け付けないアドレス（noreply@）なので、問い合わせ先を書いておく
    "このメールには返信できません。お問い合わせは、次のアドレスまでお願いいたします。",
    CONTACT_EMAIL,
    "",
    FULL_NAME,
  ];

  if (kind === "soon") {
    return {
      subject: `【${SITE_NAME}】3か月パックの期限まで、あと7日です`,
      body: [
        `いつも${APP_NAME}をご利用いただき、ありがとうございます。`,
        "",
        `3か月パックのご利用期限は ${dateLabel} です。`,
        "期限のあとも続けて使いたいときは、3か月パックの追加購入（今の期限から90日延びます）か、月額プランへのお申し込みができます。",
        "3か月パックは自動では更新されないので、何もしなければ、期限のあとは無料プランに戻ります。",
        ...footer,
      ].join("\n"),
    };
  }
  return {
    subject: `【${SITE_NAME}】3か月パックの期限が終わりました`,
    body: [
      `いつも${APP_NAME}をご利用いただき、ありがとうございます。`,
      "",
      `3か月パックのご利用期限（${dateLabel}）が終わり、無料プランに戻りました。`,
      "これまでの記録は残っています。続けて使いたいときは、もう一度お申し込みいただけます。",
      ...footer,
    ].join("\n"),
  };
}
