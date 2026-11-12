/*
  shared/billing.ts（課金の判断）の単体テスト。

  04-billing.md 5章のうち、DB や Stripe がなくても確かめられるものを、ここで確かめます。
    - 通知の種類ごとに、することが正しく決まる
    - 通知の順番が入れ替わっても、最後の状態が正しい（Stripe の取り直しを、偽の関数にして確かめる）
    - パックの延長：支払い済みのときだけ。期限内の追加購入は今の期限から延ばす
  同じ通知が同時に2回届いたときのパックの二重延長は、DynamoDB の条件つき書き込みで防ぐので、
  sandbox の DynamoDB を使うテスト（M4 ⑥）で確かめます。
*/
import { describe, expect, it } from "vitest";

import {
  decideAction,
  DELETED_CUSTOMER_METADATA_KEY,
  isDeletedCustomer,
  liveSubscriptionIdsToCancel,
  parsePlan,
  pickSubscription,
  planPassExtension,
  stripeKeyMode,
  stripeKeyProblem,
  subscriptionFields,
  type EventLike,
  type SubscriptionLike,
} from "./billing";
import { isPremium } from "./entitlement";

/** 日時（ISO）を、Stripe と同じ「1970年からの秒」にする */
const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);

/** テスト用のサブスクリプション */
function sub(id: string, status: string, periodEnd: string, created = "2026-11-01T00:00:00Z", cancel = false): SubscriptionLike {
  return {
    id,
    status,
    created: sec(created),
    cancel_at_period_end: cancel,
    items: { data: [{ current_period_end: sec(periodEnd) }] },
  };
}

/** テスト用の通知 */
function event(type: string, object: EventLike["data"]["object"], created = "2026-11-10T00:00:00Z"): EventLike {
  return { id: `evt_${type}`, type, created: sec(created), data: { object } };
}

describe("parsePlan", () => {
  it("monthly と pass だけを受け付ける", () => {
    expect(parsePlan("monthly")).toBe("monthly");
    expect(parsePlan("pass")).toBe("pass");
    expect(() => parsePlan("yearly")).toThrow();
    expect(() => parsePlan(undefined)).toThrow();
  });
});

describe("isDeletedCustomer（退会した人の Customer か）", () => {
  it("印の名前は deleteAccount との約束（kamokub_deleted_at）", () => {
    expect(DELETED_CUSTOMER_METADATA_KEY).toBe("kamokub_deleted_at");
  });

  it("退会の日時が入っていれば、退会した人", () => {
    expect(isDeletedCustomer({ sub: "user-1", kamokub_deleted_at: "2026-11-10T00:00:00.000Z" })).toBe(true);
  });

  it("印がない・空の文字列・metadata がない → 退会していない", () => {
    expect(isDeletedCustomer({ sub: "user-1" })).toBe(false);
    expect(isDeletedCustomer({ sub: "user-1", kamokub_deleted_at: "" })).toBe(false);
    expect(isDeletedCustomer({ kamokub_deleted_at: "  " })).toBe(false);
    expect(isDeletedCustomer(null)).toBe(false);
    expect(isDeletedCustomer(undefined)).toBe(false);
  });
});

describe("liveSubscriptionIdsToCancel（退会した人に残っている subscription）", () => {
  it("解約済み・始まらなかったもの以外を、解約が必要なものとして返す", () => {
    const subs = [
      { id: "sub_active", status: "active" },
      { id: "sub_canceled", status: "canceled" },
      { id: "sub_past_due", status: "past_due" },
      { id: "sub_expired", status: "incomplete_expired" },
      { id: "sub_incomplete", status: "incomplete" },
    ];
    expect(liveSubscriptionIdsToCancel(subs)).toEqual(["sub_active", "sub_past_due", "sub_incomplete"]);
  });

  it("状態が分からないものも、解約する側に倒す", () => {
    expect(liveSubscriptionIdsToCancel([{ id: "sub_x", status: "" }])).toEqual(["sub_x"]);
  });

  it("すべて終わっていれば、空の配列", () => {
    expect(liveSubscriptionIdsToCancel([{ id: "sub_a", status: "canceled" }])).toEqual([]);
    expect(liveSubscriptionIdsToCancel([])).toEqual([]);
  });
});

describe("decideAction（通知ごとにすること）", () => {
  it("パックの支払い完了 → 期限を延ばす。支払い時刻は通知の created", () => {
    const a = decideAction(
      event("checkout.session.completed", { id: "cs_1", mode: "payment", customer: "cus_1" }, "2026-11-10T03:00:00Z"),
    );
    expect(a).toEqual({
      kind: "extend-pass",
      customerId: "cus_1",
      sessionId: "cs_1",
      paidAt: new Date("2026-11-10T03:00:00Z"),
    });
  });

  it("月額の申し込み完了・サブスクリプションの変化 → 取り直して反映", () => {
    for (const type of ["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"]) {
      expect(decideAction(event(type, { id: "sub_1", customer: "cus_1" }))).toEqual({
        kind: "sync-subscription",
        customerId: "cus_1",
      });
    }
    expect(
      decideAction(event("checkout.session.completed", { id: "cs_2", mode: "subscription", customer: { id: "cus_2" } })),
    ).toEqual({ kind: "sync-subscription", customerId: "cus_2" });
  });

  it("支払いの失敗 → 記録だけ。知らない種類 → 何もしない", () => {
    expect(decideAction(event("invoice.payment_failed", { id: "in_1", customer: "cus_1" })).kind).toBe("log-only");
    expect(decideAction(event("charge.refunded", { id: "ch_1" })).kind).toBe("ignore");
  });

  it("Customer が入っていない通知はエラー（500 を返して再送してもらう）", () => {
    expect(() => decideAction(event("customer.subscription.updated", { id: "sub_1", customer: null }))).toThrow();
  });
});

describe("pickSubscription・subscriptionFields（Entitlement に書く値）", () => {
  it("期間の終わりは items 側の current_period_end から取る", () => {
    const f = subscriptionFields(sub("sub_1", "active", "2026-12-10T00:00:00Z"));
    expect(f).toEqual({
      subscriptionId: "sub_1",
      subscriptionStatus: "active",
      currentPeriodEnd: "2026-12-10T00:00:00.000Z",
      cancelAtPeriodEnd: false,
    });
  });

  it("期間末の解約は、cancel_at_period_end でも cancel_at でも「解約予定」になる", () => {
    expect(subscriptionFields(sub("s", "active", "2026-12-10T00:00:00Z", undefined, true)).cancelAtPeriodEnd).toBe(true);
    const withCancelAt = { ...sub("s", "active", "2026-12-10T00:00:00Z"), cancel_at: sec("2026-12-10T00:00:00Z") };
    expect(subscriptionFields(withCancelAt).cancelAtPeriodEnd).toBe(true);
  });

  it("解約済みの古いものと、有効な新しいものがあれば、有効なほうを反映する", () => {
    const old = sub("sub_old", "canceled", "2026-10-01T00:00:00Z", "2026-09-01T00:00:00Z");
    const now = sub("sub_new", "active", "2026-12-10T00:00:00Z", "2026-11-10T00:00:00Z");
    expect(pickSubscription([old, now])?.id).toBe("sub_new");
    expect(pickSubscription([now, old])?.id).toBe("sub_new");
  });

  it("有効なものがなければ、一番新しいものの状態（例：past_due）を反映する", () => {
    const a = sub("sub_a", "canceled", "2026-10-01T00:00:00Z", "2026-09-01T00:00:00Z");
    const b = sub("sub_b", "past_due", "2026-12-01T00:00:00Z", "2026-11-01T00:00:00Z");
    expect(pickSubscription([a, b])?.id).toBe("sub_b");
  });

  it("サブスクリプションがなければ「月額プランなし」", () => {
    expect(subscriptionFields(pickSubscription([]))).toEqual({
      subscriptionId: null,
      subscriptionStatus: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });
  });
});

describe("通知の順番が入れ替わっても、最後の状態が正しい", () => {
  /*
    Stripe 上の「今の状態」：月額を申し込み（created）→ 期間末に解約を予約（updated）→ 期間が終わって解約（deleted）。
    Webhook はどの通知でも「Stripe から取り直して書く」ので、届く順番に関係なく、
    最後に書かれるのは Stripe の今の状態（解約済み）になるはずです。
  */
  const finalState = [sub("sub_1", "canceled", "2026-12-10T00:00:00Z", "2026-11-10T00:00:00Z", true)];
  const fetchSubscriptions = () => finalState; // 偽の「Stripe から取り直す」関数

  const events = [
    event("customer.subscription.created", { id: "sub_1", customer: "cus_1" }),
    event("customer.subscription.updated", { id: "sub_1", customer: "cus_1" }),
    event("customer.subscription.deleted", { id: "sub_1", customer: "cus_1" }),
  ];

  /** 通知を順に処理して、最後に Entitlement に書かれた値を返す */
  function run(order: EventLike[]) {
    let written = subscriptionFields(null);
    for (const e of order) {
      const action = decideAction(e);
      if (action.kind === "sync-subscription") written = subscriptionFields(pickSubscription(fetchSubscriptions()));
    }
    return written;
  }

  it("どの順番で届いても、同じ結果（解約済み）になり、有料ではなくなる", () => {
    const orders = [
      [0, 1, 2],
      [2, 1, 0],
      [1, 2, 0],
      [2, 0, 1],
    ];
    const results = orders.map((o) => run(o.map((i) => events[i])));
    for (const r of results) {
      expect(r).toEqual(results[0]);
      expect(r.subscriptionStatus).toBe("canceled");
      expect(isPremium(r, new Date("2026-11-20T00:00:00Z"))).toBe(false);
    }
  });

  it("同じ通知が2回届いても、結果は変わらない", () => {
    expect(run([events[0], events[0], events[1], events[1]])).toEqual(run([events[0], events[1]]));
  });
});

describe("planPassExtension（3か月パックの延長）", () => {
  const paid = { id: "cs_1", mode: "payment", payment_status: "paid" };
  const paidAt = new Date("2026-11-10T00:00:00Z");

  it("初回：支払い時刻から90日", () => {
    expect(planPassExtension(paid, null, paidAt)).toEqual({ ok: true, newExpiresAt: "2027-02-08T00:00:00.000Z" });
  });

  it("期限内の追加購入：今の期限から90日（残りの日数が消えない）", () => {
    const r = planPassExtension(paid, "2026-12-01T00:00:00.000Z", paidAt);
    expect(r).toEqual({ ok: true, newExpiresAt: "2027-03-01T00:00:00.000Z" });
  });

  it("期限切れのあとの購入：支払い時刻から90日", () => {
    const r = planPassExtension(paid, "2026-10-01T00:00:00.000Z", paidAt);
    expect(r).toEqual({ ok: true, newExpiresAt: "2027-02-08T00:00:00.000Z" });
  });

  it("支払いが終わっていない・1回払いでない手続きでは延ばさない", () => {
    expect(planPassExtension({ ...paid, payment_status: "unpaid" }, null, paidAt).ok).toBe(false);
    expect(planPassExtension({ ...paid, mode: "subscription" }, null, paidAt).ok).toBe(false);
  });

  it("パックと月額の両方を持っていれば、どちらかが有効なら有料（要確認事項 Q5 が決まるまでの扱い）", () => {
    const ent = {
      ...subscriptionFields(sub("sub_1", "canceled", "2026-11-01T00:00:00Z")),
      passExpiresAt: "2027-01-01T00:00:00.000Z",
    };
    expect(isPremium(ent, new Date("2026-11-20T00:00:00Z"))).toBe(true);
  });
});

describe("stripeKeyProblem（この環境で使ってよい秘密鍵か）", () => {
  it("鍵の頭の文字で、テストモードか本番モードかを見分ける（sk_ も rk_ も）", () => {
    expect(stripeKeyMode("sk_test_abc")).toBe("test");
    expect(stripeKeyMode("rk_test_abc")).toBe("test");
    expect(stripeKeyMode("sk_live_abc")).toBe("live");
    expect(stripeKeyMode("rk_live_abc")).toBe("live");
    expect(stripeKeyMode("pk_live_abc")).toBe("unknown"); // 公開鍵は秘密鍵の代わりにならない
  });

  it("テストモードの鍵は、どの環境でも使える", () => {
    expect(stripeKeyProblem("sk_test_abc", false)).toBeNull();
    expect(stripeKeyProblem("sk_test_abc", true)).toBeNull();
  });

  it("本番モードの鍵は、本番（main）の環境でだけ使える", () => {
    expect(stripeKeyProblem("sk_live_abc", true)).toBeNull();
    expect(stripeKeyProblem("rk_live_abc", true)).toBeNull();
    // dev・sandbox で本番の鍵が使われると、テストのつもりで本当に請求してしまうので断る
    expect(stripeKeyProblem("sk_live_abc", false)).not.toBeNull();
  });

  it("形のおかしい値は、どの環境でも断る。理由に鍵そのものは含めない", () => {
    const reason = stripeKeyProblem("pk_live_secret123", true);
    expect(reason).not.toBeNull();
    expect(reason).not.toContain("secret123");
  });
});
