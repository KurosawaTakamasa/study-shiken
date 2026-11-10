/*
  shared/account-deletion.ts の単体テスト。
  退会の Lambda が「Stripe で解約するか」「支払いフォームがもう閉じているか」「見つからないエラーを成功とみなすか」
  「25件ずつに分けるか」を正しく判断できることと、手順名・画面のメッセージ・索引の名前の決まりを確かめます。
*/
import { describe, expect, it } from "vitest";

import {
  chunk,
  DELETE_ACCOUNT_FAILED_MESSAGE,
  DELETED_USER_ID,
  isCheckoutSessionClosed,
  isStripeResourceMissing,
  shouldCancelSubscription,
  toKebabCase,
  USER_ID_INDEX,
} from "./account-deletion";

describe("shouldCancelSubscription", () => {
  it("続いている契約（active・trialing・past_due・unpaid・incomplete・paused）は解約する", () => {
    for (const s of ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"]) {
      expect(shouldCancelSubscription(s)).toBe(true);
    }
  });

  it("もう終わっている契約（canceled・incomplete_expired）は解約しない", () => {
    expect(shouldCancelSubscription("canceled")).toBe(false);
    expect(shouldCancelSubscription("incomplete_expired")).toBe(false);
  });

  it("状態が分からないときは、引き落としが続かないように解約する側に倒す", () => {
    expect(shouldCancelSubscription(null)).toBe(true);
    expect(shouldCancelSubscription(undefined)).toBe(true);
    expect(shouldCancelSubscription("")).toBe(true);
    expect(shouldCancelSubscription("something_new")).toBe(true);
  });
});

describe("isStripeResourceMissing", () => {
  it("code が resource_missing のエラーだけ true", () => {
    expect(isStripeResourceMissing({ code: "resource_missing", message: "No such subscription" })).toBe(true);
    const err = Object.assign(new Error("No such customer"), { code: "resource_missing" });
    expect(isStripeResourceMissing(err)).toBe(true);
  });

  it("ほかのエラーや、エラーでないものは false", () => {
    expect(isStripeResourceMissing({ code: "rate_limit" })).toBe(false);
    expect(isStripeResourceMissing(new Error("network"))).toBe(false);
    expect(isStripeResourceMissing(null)).toBe(false);
    expect(isStripeResourceMissing("resource_missing")).toBe(false);
  });
});

describe("chunk", () => {
  it("決まった件数ずつに分け、最後は余りになる", () => {
    const items = Array.from({ length: 53 }, (_, i) => i);
    const parts = chunk(items, 25);
    expect(parts.map((p) => p.length)).toEqual([25, 25, 3]);
    expect(parts.flat()).toEqual(items);
  });

  it("空の配列なら空の配列を返す", () => {
    expect(chunk([], 25)).toEqual([]);
  });

  it("ちょうど割り切れるときは、空の小分けを作らない", () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it("size が1未満・整数でないときはエラー", () => {
    expect(() => chunk([1], 0)).toThrow();
    expect(() => chunk([1], 1.5)).toThrow();
  });
});

describe("DELETED_USER_ID", () => {
  it("Cognito の sub（UUID の形）と重ならない値である", () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(uuid.test(DELETED_USER_ID)).toBe(false);
  });
});

describe("isCheckoutSessionClosed", () => {
  it("支払いが終わった（complete）・期限切れ（expired）は、もう閉じている", () => {
    expect(isCheckoutSessionClosed("complete")).toBe(true);
    expect(isCheckoutSessionClosed("expired")).toBe(true);
  });

  it("まだ開いている（open）・状態が分からないときは、閉じていないとみなす（エラーのまま止める側に倒す）", () => {
    expect(isCheckoutSessionClosed("open")).toBe(false);
    expect(isCheckoutSessionClosed(null)).toBe(false);
    expect(isCheckoutSessionClosed(undefined)).toBe(false);
    expect(isCheckoutSessionClosed("")).toBe(false);
  });
});

describe("toKebabCase", () => {
  it("モデルの名前を、小文字のケバブケースにする", () => {
    expect(toKebabCase("ExamSession")).toBe("exam-session");
    expect(toKebabCase("AnswerHistory")).toBe("answer-history");
    expect(toKebabCase("PassPurchase")).toBe("pass-purchase");
    expect(toKebabCase("UserStats")).toBe("user-stats");
  });

  it("1語の名前は小文字にするだけ", () => {
    expect(toKebabCase("Attempt")).toBe("attempt");
    expect(toKebabCase("Entitlement")).toBe("entitlement");
  });
});

describe("DELETE_ACCOUNT_FAILED_MESSAGE", () => {
  it("内部の手順名（英字の step）を含まない", () => {
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).not.toMatch(/[A-Za-z]/);
  });

  it("依頼の形（お試しください）にせず、もう一度押せば残りが消えることを伝える", () => {
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).not.toContain("ください");
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).toContain("もう一度");
  });
});

describe("USER_ID_INDEX", () => {
  it("どの索引も userId で引く名前（…ByUserId…）で、モデルの名前（先頭は小文字）から始まる", () => {
    for (const [model, index] of Object.entries(USER_ID_INDEX)) {
      // 例：ExamSession → "examSessionsByUserId"。複数形の付け方（s・ies）までは確かめない
      const head = model[0].toLowerCase() + model.slice(1, -1);
      expect(index.startsWith(head)).toBe(true);
      expect(index).toContain("ByUserId");
    }
  });
});
