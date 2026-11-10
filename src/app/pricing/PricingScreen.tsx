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
  見た目は docs/design/guidelines.md に合わせ、共通の部品（Card・Notice・Button）を使います（M5）。
  ここで表示する「有料会員です」は、表示のためだけのものです。有料の問題を返すかどうかは、必ずサーバーが判断します。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { isPremium } from "../../../shared/entitlement";
import { CheckoutForm } from "@/components/pricing/CheckoutForm";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { createCheckout, createPortal, fetchMyEntitlement, type MyEntitlement } from "@/lib/api";
import { useMounted } from "@/lib/use-mounted";

type Plan = "monthly" | "pass";

/** プランの説明（04-billing.md 1章） */
const PLANS: { id: Plan; name: string; price: string; unit: string; note: string; points: string[] }[] = [
  {
    id: "monthly",
    name: "月額プラン",
    price: "500円",
    unit: "／月（税込）",
    note: "試験まで続けて使いたい人に",
    points: ["毎月自動で更新されます", "いつでも解約でき、次の更新日までは使えます"],
  },
  {
    id: "pass",
    name: "3か月パック",
    price: "1,200円",
    unit: "（税込・1回払い）",
    note: "試験の前にまとめて使いたい人に",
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
  const [busy, setBusy] = useState<Plan | "portal" | null>(null); //           処理中の操作（押したボタンに「準備しています…」と出す）
  const [error, setError] = useState("");

  /*
    支払いフォームの見出し。フォームを出したときに、ここへキーボードの位置（フォーカス）を移す。
    画面の中身が大きく入れ替わるので、移さないと、キーボードや読み上げソフトの人が迷子になるため。
  */
  const checkoutHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (plan && clientSecret) checkoutHeadingRef.current?.focus();
  }, [plan, clientSecret]);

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
    setBusy(p);
    setError("");
    try {
      setClientSecret(await createCheckout(p));
      setPlan(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  /** プランの管理（Stripe Customer Portal）へ移動する */
  async function manage() {
    setBusy("portal");
    setError("");
    try {
      window.location.href = await createPortal();
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  if (authStatus === "configuring") return <p className="mb-8 text-sub">読み込んでいます…</p>;

  // 支払いフォームを表示しているとき
  if (plan && clientSecret) {
    const chosen = PLANS.find((p) => p.id === plan)!;
    return (
      <Card as="section" aria-labelledby="checkout-heading" className="mb-8">
        {/* tabIndex={-1} ＝ Tab キーでは止まらないが、プログラムからフォーカスを移せるようにする */}
        <h2 id="checkout-heading" ref={checkoutHeadingRef} tabIndex={-1} className="mb-1 text-lg font-bold text-navy">
          {chosen.name}
          <span className="ml-2 font-normal text-ink">
            {chosen.price}
            {chosen.unit}
          </span>
        </h2>
        <p className="mb-4 text-sm text-sub">
          カード番号は Stripe（決済会社）の画面に入力され、このサイトには保存されません。
        </p>
        <CheckoutForm clientSecret={clientSecret} onConfirmed={() => router.push("/pricing/success")} />
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => {
            setPlan(null);
            setClientSecret(null);
          }}
        >
          プランの選択に戻る
        </Button>
      </Card>
    );
  }

  const now = new Date();
  const subscriptionActive =
    !!ent && isPremium({ ...ent, passExpiresAt: null }, now); // 月額プランが有効か（表示用）
  const passActive = !!ent?.passExpiresAt && Date.parse(ent.passExpiresAt) > now.getTime();

  return (
    <div className="mb-8">
      {signedIn && ent !== undefined && (subscriptionActive || passActive) && (
        <Notice kind="success" title="有料会員です" className="mb-6" data-testid="current-plan">
          {subscriptionActive && ent?.currentPeriodEnd && (
            <p>
              月額プラン：
              {ent.cancelAtPeriodEnd
                ? `解約の手続き済み。${dateLabel(ent.currentPeriodEnd)}まで使えます`
                : `次の更新日は ${dateLabel(ent.currentPeriodEnd)} です`}
            </p>
          )}
          {passActive && ent?.passExpiresAt && <p>3か月パック：{dateLabel(ent.passExpiresAt)}まで使えます</p>}
        </Notice>
      )}

      <section aria-labelledby="plans-heading" className="mb-6">
        <h2 id="plans-heading" className="mb-3 text-lg font-bold text-navy">
          有料プランを選ぶ
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PLANS.map((p) => (
            <Card
              key={p.id}
              as="section"
              className="flex flex-col"
              data-testid={`plan-${p.id}`}
              aria-labelledby={`plan-${p.id}-heading`}
            >
              <h3 id={`plan-${p.id}-heading`} className="text-lg font-bold text-navy">
                {p.name}
              </h3>
              <p className="mb-1 text-sm text-sub">{p.note}</p>
              <p className="mb-3">
                <span className="text-3xl font-bold text-ink">{p.price}</span>
                <span className="text-sm text-sub">{p.unit}</span>
              </p>
              <ul className="mb-5 space-y-1 text-sm">
                {p.points.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span aria-hidden="true" className="font-bold text-ok">
                      ✓
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto">
                {!signedIn ? (
                  <LinkButton href="/login?next=/pricing" className="w-full">
                    ログインして申し込む
                  </LinkButton>
                ) : p.id === "monthly" && subscriptionActive ? (
                  <p className="flex min-h-11 items-center justify-center rounded-md border-2 border-ok bg-green-50 font-bold text-ok">
                    ◯ 登録済みです
                  </p>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => void start(p.id)}
                    disabled={busy !== null || ent === undefined}
                  >
                    {busy === p.id ? "準備しています…" : p.id === "pass" && passActive ? "期限を90日延ばす" : "申し込む"}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {error && (
        <Notice kind="error" title="うまくいきませんでした" className="mb-6">
          <p>{error}</p>
        </Notice>
      )}

      {signedIn && ent?.stripeCustomerId && (
        <Card as="section" aria-labelledby="manage-heading">
          <h2 id="manage-heading" className="mb-1 text-lg font-bold text-navy">
            プランの管理
          </h2>
          <p className="mb-3 text-sm text-sub">解約・カードの変更・領収書の確認ができます。</p>
          <Button variant="secondary" onClick={() => void manage()} disabled={busy !== null}>
            {busy === "portal" ? "開いています…" : "プランの管理（Stripe の画面が開きます）"}
          </Button>
        </Card>
      )}
    </div>
  );
}
