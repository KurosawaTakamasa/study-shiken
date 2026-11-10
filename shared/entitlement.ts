/*
  ================================================================
  権利（Entitlement）の判定
  ================================================================
  「この利用者は有料会員か」「このセットの本文・解説を返してよいか」を決める関数です。
  docs/spec/04-billing.md の2章のとおりに作り、entitlement.test.ts で単体テストしています。

  この関数は、必ずサーバー側（Lambda）で使います。
  画面にも「有料会員です」と表示しますが、画面の表示は開発者ツールで簡単に書き換えられるため、
  それを信じてデータを返すと、無料の利用者に有料の問題が見えてしまうからです
  （CLAUDE.md の「絶対に守るルール」2）。

  日時は、DynamoDB に保存する形と同じ「ISO 形式の文字列」（例："2026-12-01T00:00:00.000Z"）で受け取ります。
  「今の時刻」は引数で受け取ります（テストで時刻を自由に決められるようにするため）。
*/

/**
 * 権利の判定に使う項目（DynamoDB の Entitlement のうち、判定に関係するものだけ）。
 * まだ一度も購入していない利用者には Entitlement がないので、null も受け付けます。
 */
export type EntitlementLike = {
  subscriptionStatus?: string | null; // 月額プランの状態（Stripe の status。"active" など）
  currentPeriodEnd?: string | null; //   月額プランの今の期間の終わり
  passExpiresAt?: string | null; //      3か月パックの期限
} | null | undefined;

/**
 * 有料扱いにする月額プランの状態。
 * "trialing" はお試し期間中（今は使っていないが、Stripe の状態として有料扱いにしておく）。
 * "past_due"（支払いに失敗している）は有料扱いにしない（04-billing.md 2章）。
 */
const PREMIUM_STATUSES = new Set(["active", "trialing"]);

/** 3か月パックの日数 */
export const PASS_DAYS = 90;

/**
 * 文字列の日時を、比べられる数（1970年からのミリ秒）にする。読めない値は null。
 * 読めない値を「期限切れ」と同じに扱うことで、データがおかしいときに有料扱いにならないようにする。
 */
function toTime(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/**
 * 有料会員かどうか。
 *
 * 次のどちらかなら有料会員です。
 *   - 月額プランが有効（active / trialing）で、今の期間の終わりより前
 *   - 3か月パックの期限より前
 * 期限ちょうどの時刻は「期限切れ」とします（"より前" で比べる）。
 *
 * @param ent 利用者の Entitlement（なければ null）
 * @param now 今の時刻
 * @returns 有料会員なら true
 */
export function isPremium(ent: EntitlementLike, now: Date): boolean {
  if (!ent) return false;
  const t = now.getTime();
  return subscriptionActiveAt(ent, t) || passActiveAt(ent, t);
}

/**
 * 月額プランが有効か（状態が active / trialing で、今の期間の終わりより前か）。
 * isPremium と planStatus の両方で使うので、判定をここ1か所にまとめています
 * （同じ条件を2か所に書くと、片方だけ直し忘れることがあるため）。
 *
 * @param ent 利用者の Entitlement（null ではないもの）
 * @param t 今の時刻（1970年からのミリ秒）
 * @returns 有効なら true
 */
function subscriptionActiveAt(ent: NonNullable<EntitlementLike>, t: number): boolean {
  const periodEnd = toTime(ent.currentPeriodEnd);
  return !!ent.subscriptionStatus && PREMIUM_STATUSES.has(ent.subscriptionStatus) && periodEnd !== null && periodEnd > t;
}

/**
 * 3か月パックが有効か（期限より前か）。
 *
 * @param ent 利用者の Entitlement（null ではないもの）
 * @param t 今の時刻（1970年からのミリ秒）
 * @returns 有効なら true
 */
function passActiveAt(ent: NonNullable<EntitlementLike>, t: number): boolean {
  const passEnd = toTime(ent.passExpiresAt);
  return passEnd !== null && passEnd > t;
}

/**
 * planStatus の返す値（月額プランと3か月パックの、それぞれの状態）。
 * 期限は、有効なときだけ入れます（有効でなければ null）。
 */
export type PlanStatus = {
  subscriptionActive: boolean; //      月額プランが有効か
  subscriptionEnd: string | null; //   月額プランの今の期間の終わり（＝次の更新日、または解約済みなら使える最後の日）
  passActive: boolean; //              3か月パックが有効か
  passExpiresAt: string | null; //     3か月パックの期限
};

/**
 * 月額プランと3か月パックが、それぞれ有効かどうかと、その期限。
 *
 * isPremium は「どちらかが有効なら有料会員」という1つの答えだけを返しますが、
 * マイページ・退会の画面では「月額プランは〇月〇日まで」「3か月パックは〇月〇日まで」と、
 * 2つを分けて表示したいので、この関数でまとめて調べます。
 * 判定の条件は isPremium と同じです（同じ関数 subscriptionActiveAt・passActiveAt を使う）。
 *
 * 注意：この関数は「表示のため」に画面側でも使います。
 * データを返してよいかの判定は、これまでどおりサーバー側で isPremium を使って行います。
 *
 * @param ent 利用者の Entitlement（なければ null）
 * @param now 今の時刻
 * @returns それぞれの「有効か」と「期限」
 */
export function planStatus(ent: EntitlementLike, now: Date): PlanStatus {
  if (!ent) return { subscriptionActive: false, subscriptionEnd: null, passActive: false, passExpiresAt: null };
  const t = now.getTime();
  const subscriptionActive = subscriptionActiveAt(ent, t);
  const passActive = passActiveAt(ent, t);
  return {
    subscriptionActive,
    // 有効なときは、subscriptionActiveAt が currentPeriodEnd を読めた日時だと確かめているので、null にはならない
    subscriptionEnd: subscriptionActive ? (ent.currentPeriodEnd ?? null) : null,
    passActive,
    passExpiresAt: passActive ? (ent.passExpiresAt ?? null) : null,
  };
}

/**
 * 3か月パックを買ったときの、新しい期限を計算する。
 *
 * 「今の期限」と「支払った時刻」の遅いほうから90日延ばします。
 *   - 期限内に追加で買った → 今の期限から延ばす（買った日から数えると、残りの日数が消えてしまうため）
 *   - 初めて買った・期限が切れていた → 支払った時刻から延ばす
 *
 * @param currentExpiresAt 今の期限（なければ null）
 * @param paidAt 支払った時刻
 * @returns 新しい期限（ISO 形式の文字列）
 */
export function extendPass(currentExpiresAt: string | null | undefined, paidAt: Date): string {
  const current = toTime(currentExpiresAt);
  const base = current !== null && current > paidAt.getTime() ? current : paidAt.getTime();
  return new Date(base + PASS_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * セットの本文・解説を返してよいかどうか。
 * 無料セットはだれでも（ゲストも）、有料セットは有料会員だけ。
 *
 * @param set セット（isFree だけを見る）
 * @param ent 利用者の Entitlement。ゲストなら null
 * @param now 今の時刻
 * @returns 返してよければ true
 */
export function canAccessSet(set: { isFree: boolean }, ent: EntitlementLike, now: Date): boolean {
  return set.isFree || isPremium(ent, now);
}
