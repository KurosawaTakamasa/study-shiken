/*
  ================================================================
  課金（Stripe）の判断：プラン、Webhook の通知ごとの処理、Entitlement に書く値
  ================================================================
  docs/spec/04-billing.md の4章を、Stripe や DB に触れない「純粋な関数」にしたものです。
  実際の通信（Stripe の API・DynamoDB）は Lambda（stripeWebhook など）が行い、
  「何をするか」「何を書くか」の判断だけをここで行います。billing.test.ts で単体テストしています。

  ■ 用語
    Webhook      … Stripe から、このアプリのサーバーへ「支払いが終わった」などを知らせてくる通知
    サブスクリプション（subscription）… 月額プランのような、自動で更新される契約
    Checkout Session … 1回分の支払いの手続き。支払いフォームはこれを元に表示される
    Customer     … Stripe 側の「お客さん」の記録。Cognito の利用者1人に1つ作る

  ■ 通知は「順番どおりに届く」とは限らない
    Stripe の通知は、送った順に届くとは限らず、同じ通知が2回届くこともあります。
    そのため、通知の中身（その時点の状態）をそのまま書き込むと、あとから届いた古い通知で
    新しい状態を上書きしてしまうおそれがあります。
    そこで、サブスクリプションについては「通知が来たら、Stripe から今の状態を取り直して書く」ようにします。
    何回、どの順番で通知が来ても、最後に書かれるのは Stripe の今の状態なので、結果は正しくなります。

  ■ 3か月パックだけは例外
    パックは「今の期限に90日を足す」処理なので、取り直しでは済みません（2回行うと180日延びる）。
    同じ支払いで2回延ばさないための工夫は、Lambda 側（DynamoDB の条件つき書き込み）で行います（04-billing.md 4-2-1）。
    ここでは「延ばしてよい支払いか」と「新しい期限」の計算だけを行います。
*/

import { shouldCancelSubscription } from "./account-deletion";
import { extendPass } from "./entitlement";

// ---------------------------------------------------------------
// プラン
// ---------------------------------------------------------------

/**
 * Stripe の API バージョン（04-billing.md 3章で固定）。
 * Stripe は API の形をバージョンごとに変えるので、使うバージョンを決めておかないと、
 * Stripe 側の既定のバージョンが変わったときに、急に動かなくなるおそれがあります。
 * SDK（stripe パッケージ）も、このバージョンに合う 22.0.2 に固定しています。
 */
export const STRIPE_API_VERSION = "2026-03-25.dahlia";

/** 商品（Stripe の Product）を見分けるための印（metadata）。設定スクリプトが「もう作ってあるか」を探すのに使う */
export const PRODUCT_METADATA = { app: "kamokub", product: "premium" } as const;

/** プランごとの価格（日本円。小数のない通貨なので、500 は 500円） */
export const PLAN_PRICES: Record<"monthly" | "pass", number> = { monthly: 500, pass: 1200 };

/** プラン：monthly＝月額プラン、pass＝3か月パック */
export type Plan = "monthly" | "pass";

/**
 * プランごとの Stripe の価格の lookup_key（検索用の名前）。
 * 価格の ID（price_…）は環境ごとに違うので、コードには lookup_key だけを書き、
 * 実際の価格は Stripe に lookup_key で問い合わせて探します（scripts/stripe-setup.ts で作る）。
 */
export const PLAN_LOOKUP_KEYS: Record<Plan, string> = {
  monthly: "monthly_500",
  pass: "pass_90d_1200",
};

/** プランごとの Checkout Session の mode（subscription＝自動更新の契約、payment＝1回払い） */
export const PLAN_CHECKOUT_MODES: Record<Plan, "subscription" | "payment"> = {
  monthly: "subscription",
  pass: "payment",
};

/**
 * 画面から届いたプランの名前を確かめる。
 *
 * @param value 画面から届いた値
 * @returns プラン
 * @throws 決まった名前でなければエラー
 */
export function parsePlan(value: unknown): Plan {
  if (value === "monthly" || value === "pass") return value;
  throw new Error("プランの指定が正しくありません");
}

/**
 * Webhook で受け取る通知の種類（Stripe に登録する一覧。scripts/stripe-setup.ts で使う）。
 * ここにない種類の通知は、届いても何もしません。
 */
export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded", // 支払いが後から完了する方法のとき（カードでは使われないが、念のため）
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_failed",
] as const;

// ---------------------------------------------------------------
// Stripe の鍵の種類（テストモードか本番モードか）
// ---------------------------------------------------------------

/*
  Stripe の秘密鍵は、頭の文字でモードが分かります。
    sk_test_・rk_test_ … テストモード（お金は動かない）
    sk_live_・rk_live_ … 本番モード（本当にお金が動く）
  sk_ は全部の操作ができる鍵、rk_ は使える操作を絞った鍵（restricted key）です。どちらも受け付けます。

  本番モードの鍵は、本番（main ブランチ）の Lambda だけが使えるようにします。
  dev・sandbox は開発と確認のための環境なので、そこで本番の鍵が使われると、
  テストのつもりの操作で本当に請求してしまうおそれがあるためです。
  例えば、Amplify の「全ブランチ共通（shared）」の秘密の値に、まちがえて本番の鍵を入れてしまっても、
  dev の Lambda はここで止まるので、本当の請求は起きません。
*/

/** 秘密鍵のモード。どちらでもない形の値は "unknown" */
export type StripeKeyMode = "test" | "live" | "unknown";

/**
 * 秘密鍵の頭の文字から、テストモードか本番モードかを見分ける。
 *
 * @param key 秘密鍵（STRIPE_SECRET_KEY）
 * @returns "test"・"live"・"unknown"
 */
export function stripeKeyMode(key: string): StripeKeyMode {
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  return "unknown";
}

/**
 * この環境で、この秘密鍵を使ってよいかを確かめる。
 *
 * @param key 秘密鍵
 * @param allowLive 本番モードの鍵を使ってよい環境か（main ブランチの Lambda だけ true。amplify/backend.ts で設定）
 * @returns 使ってよければ null、だめなら理由（鍵そのものは理由に含めない。ログに秘密が残らないように）
 */
export function stripeKeyProblem(key: string, allowLive: boolean): string | null {
  const mode = stripeKeyMode(key);
  if (mode === "test") return null; // テストモードの鍵は、どの環境でも使ってよい（本番もテストモードの間はこれ）
  if (mode === "live") return allowLive ? null : "本番モードの鍵は、本番（main）の環境でだけ使えます";
  return "STRIPE_SECRET_KEY が Stripe の秘密鍵の形ではありません";
}

// ---------------------------------------------------------------
// 退会した人の Customer（Webhook で権利を書かない相手）
// ---------------------------------------------------------------

/**
 * 退会した人の Stripe の Customer に付ける印（metadata の名前）。値は退会した日時（ISO 形式の文字列）。
 *
 * 退会（Lambda deleteAccount）では、売上の記録のために Stripe の Customer は消さずに残し、
 * 代わりにこの印を付けてから、月額プランを解約し、DB の本人のデータ（Entitlement を含む）を消します。
 * 解約すると Stripe から customer.subscription.deleted などの通知が届くので、
 * Webhook はこの印を見て「もう権利を書かない相手」だと判断します（04-billing.md 4-2）。
 * この名前は deleteAccount との約束なので、変えないでください。
 */
export const DELETED_CUSTOMER_METADATA_KEY = "kamokub_deleted_at";

/**
 * Customer が退会した人のものかを調べる。
 *
 * @param metadata Stripe の Customer の metadata（Stripe から取り直したもの。ないこともある）
 * @returns 退会の印（空でない文字列）が付いていれば true
 */
export function isDeletedCustomer(metadata: Readonly<Record<string, string>> | null | undefined): boolean {
  const value = metadata?.[DELETED_CUSTOMER_METADATA_KEY];
  // Stripe の metadata は「空の文字列を入れる」と項目が消える決まりなので、空の文字列は「印なし」とみなす
  return typeof value === "string" && value.trim() !== "";
}

/**
 * 退会した人の Customer に、まだ生きている（解約が必要な）subscription があれば、その ID を返す。
 *
 * 退会（deleteAccount）は subscription をすべて解約しますが、解約したあとに、閉じきれなかった
 * 支払いフォームから新しい申し込みが完了する、などの行き違いが起こりえます。
 * Webhook はこの関数で「退会したのに、お金を取り続ける契約が残っていないか」を調べ、
 * 残っていれば解約します（最後の守り。04-billing.md 4-2）。
 * 「解約が必要か」の判断は、退会の Lambda と同じ shouldCancelSubscription を使います
 * （状態が分からないものも「解約する」側に倒す。理由は shared/account-deletion.ts）。
 *
 * @param subs その Customer の subscription すべて（Stripe から取り直したもの。解約済みを含む）
 * @returns 解約が必要な subscription の ID の一覧（なければ空の配列）
 */
export function liveSubscriptionIdsToCancel(subs: readonly Pick<SubscriptionLike, "id" | "status">[]): string[] {
  return subs.filter((s) => shouldCancelSubscription(s.status)).map((s) => s.id);
}

// ---------------------------------------------------------------
// 通知（Webhook のイベント）ごとに、何をするか
// ---------------------------------------------------------------

/** Stripe の ID は、文字列のことも、展開されたオブジェクト（{ id: … }）のこともある */
type IdOrObject = string | { id: string } | null | undefined;

/** ID を取り出す */
function idOf(v: IdOrObject): string | null {
  if (!v) return null;
  return typeof v === "string" ? v : v.id;
}

/** 判断に使う、通知（Stripe.Event）の項目だけ */
export type EventLike = {
  id: string;
  type: string;
  created: number; // 通知のもとになった出来事の時刻（1970年からの秒）
  data: { object: { id?: string; object?: string; mode?: string | null; customer?: IdOrObject } };
};

/** 通知を受けたときにすること */
export type WebhookAction =
  /** その人のサブスクリプションを Stripe から取り直して、Entitlement に書く */
  | { kind: "sync-subscription"; customerId: string }
  /** 3か月パックの支払い：Checkout Session を取り直して確かめ、期限を延ばす */
  | { kind: "extend-pass"; customerId: string; sessionId: string; paidAt: Date }
  /** 記録（ログ）だけ残す */
  | { kind: "log-only"; message: string }
  /** 何もしない（このアプリで使わない種類の通知） */
  | { kind: "ignore" };

/**
 * 通知の種類と中身から、することを決める。
 *
 * @param event Stripe からの通知（署名を確かめたあとのもの）
 * @returns すること
 * @throws 必要な ID（Customer など）が入っていなければエラー（500 を返して、Stripe に再送してもらう）
 */
export function decideAction(event: EventLike): WebhookAction {
  const obj = event.data.object;
  const customerId = idOf(obj.customer);

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      if (!customerId || !obj.id) throw new Error(`通知 ${event.id}：Checkout Session に Customer がありません`);
      if (obj.mode === "payment") {
        /*
          支払い時刻には、通知が「届いた時刻」ではなく、出来事が起きた時刻（event.created）を使います。
          通知が遅れて届いても、利用者の期限が短くならないようにするためです（04-billing.md 4-2-1）。
        */
        return { kind: "extend-pass", customerId, sessionId: obj.id, paidAt: new Date(event.created * 1000) };
      }
      if (obj.mode === "subscription") return { kind: "sync-subscription", customerId };
      return { kind: "ignore" };
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      if (!customerId) throw new Error(`通知 ${event.id}：サブスクリプションに Customer がありません`);
      return { kind: "sync-subscription", customerId };
    case "invoice.payment_failed":
      // 状態（past_due など）の反映は、続いて届く customer.subscription.updated に任せる
      return { kind: "log-only", message: `支払いに失敗しました（Customer ${customerId ?? "不明"}）` };
    default:
      return { kind: "ignore" };
  }
}

// ---------------------------------------------------------------
// サブスクリプション → Entitlement に書く値
// ---------------------------------------------------------------

/** 判断に使う、サブスクリプション（Stripe.Subscription）の項目だけ */
export type SubscriptionLike = {
  id: string;
  status: string; //                 "active"・"past_due"・"canceled" など
  created: number;
  cancel_at_period_end: boolean;
  cancel_at?: number | null; //      解約の予定の時刻（期間末の解約をこちらで表すこともある）
  items: { data: { current_period_end: number }[] };
};

/** Entitlement のうち、月額プランについての項目 */
export type SubscriptionFields = {
  subscriptionId: string | null;
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null; // ISO 形式の日時
  cancelAtPeriodEnd: boolean;
};

/** 有効なサブスクリプションの状態（entitlement.ts の isPremium と同じ考え方） */
const LIVE_STATUSES = new Set(["active", "trialing"]);

/**
 * サブスクリプションの今の期間の終わり（1970年からの秒）。
 *
 * 2025年以降の API バージョン（このアプリは 2026-03-25.dahlia）では、期間の終わりは
 * サブスクリプション本体ではなく、中の品目（items）ごとに入っています。
 * このアプリの月額プランは品目が1つだけですが、念のため一番遅いものを使います。
 */
function periodEndOf(sub: SubscriptionLike): number | null {
  const ends = sub.items.data.map((i) => i.current_period_end);
  return ends.length > 0 ? Math.max(...ends) : null;
}

/**
 * その人のサブスクリプションの中から、Entitlement に反映するものを1つ選ぶ。
 *
 * 1人に複数ある場合（解約したあとに、もう一度申し込んだ など）に、古い解約済みのものの状態で
 * 新しい有効なものを上書きしないようにするためです。
 *   1. 有効（active・trialing）なものがあれば、その中で期間の終わりが一番遅いもの
 *   2. なければ、一番新しく作られたもの（解約済み・支払い失敗中などの状態を、そのまま反映する）
 *
 * @param subs その人のサブスクリプションすべて（Stripe から取り直したもの）
 * @returns 反映するもの。1つもなければ null
 */
export function pickSubscription(subs: readonly SubscriptionLike[]): SubscriptionLike | null {
  const live = subs.filter((s) => LIVE_STATUSES.has(s.status));
  if (live.length > 0) {
    return [...live].sort((a, b) => (periodEndOf(b) ?? 0) - (periodEndOf(a) ?? 0))[0];
  }
  return subs.length > 0 ? [...subs].sort((a, b) => b.created - a.created)[0] : null;
}

/**
 * サブスクリプションから、Entitlement に書く値を作る。
 *
 * @param sub 反映するサブスクリプション（なければ null。そのときは「月額プランなし」の値）
 * @returns Entitlement の月額プランの項目
 */
export function subscriptionFields(sub: SubscriptionLike | null): SubscriptionFields {
  if (!sub) return { subscriptionId: null, subscriptionStatus: null, currentPeriodEnd: null, cancelAtPeriodEnd: false };
  const end = periodEndOf(sub);
  return {
    subscriptionId: sub.id,
    subscriptionStatus: sub.status,
    currentPeriodEnd: end === null ? null : new Date(end * 1000).toISOString(),
    // 期間末の解約は、cancel_at_period_end か cancel_at（解約の予定の時刻）のどちらかで表される
    cancelAtPeriodEnd: sub.cancel_at_period_end || (sub.cancel_at ?? null) !== null,
  };
}

// ---------------------------------------------------------------
// 3か月パックの延長
// ---------------------------------------------------------------

/** 判断に使う、Checkout Session（Stripe.Checkout.Session）の項目だけ */
export type CheckoutSessionLike = {
  id: string;
  mode: string | null;
  payment_status: string; // "paid"・"unpaid"・"no_payment_required"
};

/** パックの延長の判断の結果 */
export type PassExtension =
  | { ok: true; newExpiresAt: string }
  | { ok: false; reason: string };

/**
 * 3か月パックの期限を、いつまで延ばすかを決める。
 *
 * @param session Stripe から取り直した Checkout Session（通知の中身ではなく、今の状態）
 * @param currentExpiresAt 今の期限（Entitlement の passExpiresAt。なければ null）
 * @param paidAt 支払い時刻（通知の created）
 * @returns 延ばしてよければ新しい期限、だめなら理由
 */
export function planPassExtension(
  session: CheckoutSessionLike,
  currentExpiresAt: string | null | undefined,
  paidAt: Date,
): PassExtension {
  if (session.mode !== "payment") return { ok: false, reason: "1回払い（3か月パック）の手続きではありません" };
  // 支払いが終わっていない（後から完了する支払い方法など）ときは、まだ延ばさない
  if (session.payment_status !== "paid") return { ok: false, reason: `まだ支払いが終わっていません（${session.payment_status}）` };
  return { ok: true, newExpiresAt: extendPass(currentExpiresAt, paidAt) };
}
