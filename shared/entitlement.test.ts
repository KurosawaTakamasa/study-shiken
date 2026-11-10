/*
  shared/entitlement.ts（権利の判定）の単体テストです。
  docs/spec/04-billing.md の5章にあるもの（期限の境目、past_due、パックの延長、パックと月額の両方）を確かめます。
*/
import { describe, expect, it } from "vitest";

import { canAccessSet, extendPass, isPremium, planStatus } from "./entitlement";

const NOW = new Date("2026-11-08T12:00:00.000Z");
const BEFORE = "2026-11-08T11:59:59.000Z"; // 今より1秒前
const AFTER = "2026-11-08T12:00:01.000Z"; //  今より1秒後
const EXACT = NOW.toISOString(); //           今ちょうど

describe("isPremium（有料会員かどうか）", () => {
  it("Entitlement がなければ無料", () => {
    expect(isPremium(null, NOW)).toBe(false);
    expect(isPremium(undefined, NOW)).toBe(false);
    expect(isPremium({}, NOW)).toBe(false);
  });

  it("月額プラン：active で期間の終わりより前なら有料", () => {
    expect(isPremium({ subscriptionStatus: "active", currentPeriodEnd: AFTER }, NOW)).toBe(true);
    expect(isPremium({ subscriptionStatus: "trialing", currentPeriodEnd: AFTER }, NOW)).toBe(true);
  });

  it("月額プラン：期間の終わりちょうど・過ぎたあとは無料", () => {
    expect(isPremium({ subscriptionStatus: "active", currentPeriodEnd: EXACT }, NOW)).toBe(false);
    expect(isPremium({ subscriptionStatus: "active", currentPeriodEnd: BEFORE }, NOW)).toBe(false);
  });

  it("月額プラン：past_due（支払い失敗）や canceled は、期間内でも無料", () => {
    expect(isPremium({ subscriptionStatus: "past_due", currentPeriodEnd: AFTER }, NOW)).toBe(false);
    expect(isPremium({ subscriptionStatus: "canceled", currentPeriodEnd: AFTER }, NOW)).toBe(false);
  });

  it("3か月パック：期限より前なら有料、ちょうど・過ぎたら無料", () => {
    expect(isPremium({ passExpiresAt: AFTER }, NOW)).toBe(true);
    expect(isPremium({ passExpiresAt: EXACT }, NOW)).toBe(false);
    expect(isPremium({ passExpiresAt: BEFORE }, NOW)).toBe(false);
  });

  it("パックと月額の両方：どちらか一方が有効なら有料", () => {
    expect(isPremium({ subscriptionStatus: "past_due", currentPeriodEnd: AFTER, passExpiresAt: AFTER }, NOW)).toBe(
      true,
    );
    expect(isPremium({ subscriptionStatus: "active", currentPeriodEnd: AFTER, passExpiresAt: BEFORE }, NOW)).toBe(
      true,
    );
    expect(isPremium({ subscriptionStatus: "past_due", currentPeriodEnd: AFTER, passExpiresAt: BEFORE }, NOW)).toBe(
      false,
    );
  });

  it("日時として読めない値は、有料扱いにしない", () => {
    expect(isPremium({ subscriptionStatus: "active", currentPeriodEnd: "あした" }, NOW)).toBe(false);
    expect(isPremium({ passExpiresAt: "" }, NOW)).toBe(false);
  });
});

describe("planStatus（月額プランと3か月パック、それぞれの状態）", () => {
  const NONE = { subscriptionActive: false, subscriptionEnd: null, passActive: false, passExpiresAt: null };

  it("Entitlement がなければ、どちらも有効ではない", () => {
    expect(planStatus(null, NOW)).toEqual(NONE);
    expect(planStatus(undefined, NOW)).toEqual(NONE);
    expect(planStatus({}, NOW)).toEqual(NONE);
  });

  it("月額プランだけが有効なら、月額の期限だけが入る", () => {
    expect(planStatus({ subscriptionStatus: "active", currentPeriodEnd: AFTER }, NOW)).toEqual({
      ...NONE,
      subscriptionActive: true,
      subscriptionEnd: AFTER,
    });
  });

  it("3か月パックだけが有効なら、パックの期限だけが入る", () => {
    expect(planStatus({ passExpiresAt: AFTER }, NOW)).toEqual({ ...NONE, passActive: true, passExpiresAt: AFTER });
  });

  it("両方が有効なら、両方の期限が入る（3か月パックがあっても、月額の判定は別に行う）", () => {
    const later = "2027-01-01T00:00:00.000Z";
    expect(planStatus({ subscriptionStatus: "active", currentPeriodEnd: AFTER, passExpiresAt: later }, NOW)).toEqual({
      subscriptionActive: true,
      subscriptionEnd: AFTER,
      passActive: true,
      passExpiresAt: later,
    });
  });

  it("期限ちょうど・過ぎたあと・past_due は有効ではなく、期限も null（isPremium と同じ境目）", () => {
    expect(planStatus({ subscriptionStatus: "active", currentPeriodEnd: EXACT, passExpiresAt: BEFORE }, NOW)).toEqual(
      NONE,
    );
    expect(planStatus({ subscriptionStatus: "past_due", currentPeriodEnd: AFTER }, NOW)).toEqual(NONE);
  });

  it("月額が切れていても、3か月パックが有効なら、パックだけが有効", () => {
    expect(
      planStatus({ subscriptionStatus: "canceled", currentPeriodEnd: AFTER, passExpiresAt: AFTER }, NOW),
    ).toEqual({ ...NONE, passActive: true, passExpiresAt: AFTER });
  });
});

describe("extendPass（3か月パックの新しい期限）", () => {
  const DAY = 24 * 60 * 60 * 1000;

  it("初めて買ったとき：支払った時刻から90日", () => {
    expect(extendPass(null, NOW)).toBe(new Date(NOW.getTime() + 90 * DAY).toISOString());
  });

  it("期限内に追加で買ったとき：今の期限から90日（残りの日数が消えない）", () => {
    const current = new Date(NOW.getTime() + 10 * DAY).toISOString();
    expect(extendPass(current, NOW)).toBe(new Date(NOW.getTime() + 100 * DAY).toISOString());
  });

  it("期限が切れたあとに買ったとき：支払った時刻から90日", () => {
    const expired = new Date(NOW.getTime() - 5 * DAY).toISOString();
    expect(extendPass(expired, NOW)).toBe(new Date(NOW.getTime() + 90 * DAY).toISOString());
  });
});

describe("canAccessSet（セットを返してよいか）", () => {
  it("無料セットは、ゲストでも返す", () => {
    expect(canAccessSet({ isFree: true }, null, NOW)).toBe(true);
  });

  it("有料セットは、有料会員にだけ返す", () => {
    expect(canAccessSet({ isFree: false }, null, NOW)).toBe(false);
    expect(canAccessSet({ isFree: false }, { subscriptionStatus: "past_due", currentPeriodEnd: AFTER }, NOW)).toBe(
      false,
    );
    expect(canAccessSet({ isFree: false }, { passExpiresAt: AFTER }, NOW)).toBe(true);
  });
});
