"use client";
/*
  ================================================================
  PricingScreen：プランの選択・支払いフォーム・今のプランの表示
  ================================================================
    ゲスト       … プランの説明と「ログインして申し込む」
    ログイン中   … 今のプラン（月額・3か月パック）を表示し、申し込みのボタンを出す
                   申し込むと、サーバー（createCheckoutSession）が支払いの準備をして、
                   このページの中に Stripe の支払いフォームを表示する
    購入したことがある人 … 「プランの管理」（解約・カードの変更・領収書。Stripe Customer Portal）

  「プランの管理」は、仕様ではマイページ（M9）に置くものです。M4 の間は、ここに置いています（開発者の了承済み）。
  ここで表示する「有料会員です」は、表示のためだけのものです。有料の問題を返すかどうかは、必ずサーバーが判断します。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { isPremium } from "../../../shared/entitlement";
import { CheckoutForm } from "@/components/pricing/CheckoutForm";
import { createCheckout, createPortal, fetchMyEntitlement, type MyEntitlement } from "@/lib/api";
import { useMounted } from "@/lib/use-mounted";

type Plan = "monthly" | "pass";

/** プランの説明（04-billing.md 1章） */
const PLANS: { id: Plan; name: string; price: string; points: string[] }[] = [
  {
    id: "monthly",
    name: "月額プラン",
    price: "500円／月（税込）",
    points: ["毎月自動で更新されます", "いつでも解約でき、次の更新日までは使えます"],
  },
  {
    id: "pass",
    name: "3か月パック",
    price: "1,200円（税込）",
    points: ["購入から90日間使えます（月あたり400円）", "自動更新なし。解約し忘れの心配がありません"],
  },
];

/** 日時を「2026年12月10日」の形にする */
function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
}

/** 料金ページの操作部分 */
export function PricingScreen() {
  const router = useRouter();
  const mounted = useMounted();
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  const [ent, setEnt] = useState<MyEntitlement | null | undefined>(undefined); // undefined＝読み込み中
  const [plan, setPlan] = useState<Plan | null>(null); //                       支払いフォームを出しているプラン
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // ログインしていれば、今のプランを読む
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMyEntitlement()
      .then((e) => {
        if (!cancelled) setEnt(e);
      })
      .catch(() => {
        if (!cancelled) setEnt(null);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /** 申し込む：サーバーに支払いの準備を頼み、フォームを表示する */
  async function start(p: Plan) {
    setBusy(true);
    setError("");
    try {
      setClientSecret(await createCheckout(p));
      setPlan(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** プランの管理（Stripe Customer Portal）へ移動する */
  async function manage() {
    setBusy(true);
    setError("");
    try {
      window.location.href = await createPortal();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  // 支払いフォームを表示しているとき
  if (plan && clientSecret) {
    const chosen = PLANS.find((p) => p.id === plan)!;
    return (
      <section aria-label="お支払い" className="rounded-md border border-line bg-paper p-4">
        <h2 className="mb-1 text-lg font-bold">
          {chosen.name}（{chosen.price}）
        </h2>
        <p className="mb-4 text-sm text-sub">カード番号は Stripe（決済会社）の画面に入力され、このサイトには保存されません。</p>
        <CheckoutForm clientSecret={clientSecret} onConfirmed={() => router.push("/pricing/success")} />
        <button
          type="button"
          onClick={() => {
            setPlan(null);
            setClientSecret(null);
          }}
          className="mt-4 text-sm text-navy underline"
        >
          プランの選択に戻る
        </button>
      </section>
    );
  }

  const now = new Date();
  const subscriptionActive =
    !!ent && isPremium({ ...ent, passExpiresAt: null }, now); // 月額プランが有効か（表示用）
  const passActive = !!ent?.passExpiresAt && Date.parse(ent.passExpiresAt) > now.getTime();

  return (
    <div>
      {signedIn && ent !== undefined && (subscriptionActive || passActive) && (
        <section className="mb-6 rounded-md border-2 border-ok bg-green-50 p-4" data-testid="current-plan">
          <h2 className="mb-2 font-bold">◯ 有料会員です</h2>
          {subscriptionActive && ent?.currentPeriodEnd && (
            <p>
              月額プラン：
              {ent.cancelAtPeriodEnd
                ? `解約の手続き済み。${dateLabel(ent.currentPeriodEnd)}まで使えます`
                : `次の更新日は ${dateLabel(ent.currentPeriodEnd)} です`}
            </p>
          )}
          {passActive && ent?.passExpiresAt && <p>3か月パック：{dateLabel(ent.passExpiresAt)}まで使えます</p>}
        </section>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {PLANS.map((p) => (
          <section key={p.id} className="flex flex-col rounded-md border border-line bg-paper p-4" data-testid={`plan-${p.id}`}>
            <h2 className="text-lg font-bold text-navy">{p.name}</h2>
            <p className="mb-2 text-xl font-bold">{p.price}</p>
            <ul className="mb-4 list-disc pl-5 text-sm text-sub">
              {p.points.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div className="mt-auto">
              {!signedIn ? (
                <Link
                  href="/login?next=/pricing"
                  className="block rounded bg-navy px-4 py-2 text-center font-bold text-white hover:bg-navy2"
                >
                  ログインして申し込む
                </Link>
              ) : p.id === "monthly" && subscriptionActive ? (
                <p className="text-sm text-sub">登録済みです</p>
              ) : (
                <button
                  type="button"
                  onClick={() => void start(p.id)}
                  disabled={busy || ent === undefined}
                  className="w-full rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2 disabled:opacity-50"
                >
                  {p.id === "pass" && passActive ? "期限を90日延ばす" : "申し込む"}
                </button>
              )}
            </div>
          </section>
        ))}
      </div>

      {error && (
        <p className="mb-4 text-sm text-ng" role="alert">
          {error}
        </p>
      )}

      {signedIn && ent?.stripeCustomerId && (
        <p className="text-sm">
          解約・カードの変更・領収書：
          <button type="button" onClick={() => void manage()} disabled={busy} className="text-navy underline">
            プランの管理（Stripe の画面が開きます）
          </button>
        </p>
      )}
    </div>
  );
}
