"use client";
/*
  ================================================================
  CheckoutForm：Stripe の支払いフォーム（埋め込みフォーム）を表示する部品
  ================================================================
  docs/spec/04-billing.md 4-1 の3。手順：
    1. Stripe.js を https://js.stripe.com/dahlia/stripe.js から読み込む
       （カード情報の安全基準〈PCI DSS〉のため、npm でまとめたり、自分のサーバーに置いたりしない）
    2. 公開鍵（pk_test_…。秘密ではない）で Stripe を初期化する
    3. initCheckoutFormSdk（clientSecret を渡す）→ createForm → mount でフォームを表示する
    4. フォームの「支払う」（confirm イベント）で、loadActions で得た confirm を呼ぶ

  カード番号などは、Stripe のフォーム（iframe ＝ ページの中に埋め込まれた、別のサイトの小さな画面）の中で
  入力されるので、このアプリのサーバーにも DB にも届きません。
  "use client" にしているのは、ブラウザで Stripe.js を動かすためです。
*/

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

import { Notice } from "@/components/ui/Card";

// ---------------------------------------------------------------
// Stripe.js の型（使う部分だけ）
// ---------------------------------------------------------------
/*
  Stripe.js は npm のパッケージとしては使わない（上の1の理由）ので、型も自分で書きます。
  ここに書いたのは、このアプリで使う関数の形だけです（docs/stripe/checkout-studio.md の見本と同じ）。
*/
type FormConfirmEvent = unknown;
type CheckoutForm = {
  mount: (selector: string | HTMLElement) => void;
  unmount?: () => void;
  on: (event: "confirm", handler: (e: FormConfirmEvent) => void) => void;
};
type CheckoutSdk = {
  createForm: (options: { layout: "expanded" }) => CheckoutForm;
  loadActions: () => Promise<
    | { type: "success"; actions: { confirm: (args: { formConfirmEvent: FormConfirmEvent }) => Promise<unknown> } }
    | { type: "error"; error: { message: string } }
  >;
};
type StripeJs = {
  initCheckoutFormSdk: (options: { clientSecret: Promise<string> | string; appearance: object }) => CheckoutSdk;
};
declare global {
  interface Window {
    Stripe?: (publishableKey: string) => StripeJs;
  }
}

/**
 * フォームの見た目（Checkout Studio で決めた設定。docs/stripe/checkout-studio.md）。
 * 色は、アプリの色（src/app/globals.css の --color-…）に合わせる（M5 で開発者と決定）。
 * フォームは Stripe の iframe の中に表示されるので、アプリの CSS（Tailwind の色）は届かない。
 * そのため、同じ色の値をここにも書いている。globals.css の色を変えたら、ここも変える。
 */
const APPEARANCE = {
  theme: "stripe",
  labels: "auto",
  inputs: "spaced",
  variables: {
    borderRadius: "4px",
    colorBackground: "#ffffff",
    colorDanger: "#c8312b", //  --color-ng（エラー）,
    colorPrimary: "#1f3a68", // --color-navy（ボタン・選んだ項目）,
    colorSuccess: "#177a42", // --color-ok（成功）,
    colorText: "#1a1a1a", //    --color-ink（文字）,
    fontFamily: "default",
    fontSizeBase: "16px",
    spacingUnit: "4px",
  },
};

/** 公開鍵（ブラウザに渡すための鍵。秘密鍵 sk_… は、ここには絶対に書かない） */
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

/**
 * 支払いフォーム。
 *
 * @param props.clientSecret createCheckoutSession が返した合言葉
 * @param props.onConfirmed 支払いの確定が終わったときに呼ぶ関数（支払いのあとの画面へ移動する）
 */
export function CheckoutForm({ clientSecret, onConfirmed }: { clientSecret: string; onConfirmed: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Stripe.js がもう読み込まれていれば（ほかの画面で読み込み済みなど）、最初から使える
  const [scriptReady, setScriptReady] = useState(() => typeof window !== "undefined" && !!window.Stripe);
  const [error, setError] = useState("");

  /*
    onConfirmed は親が描き直すたびに新しい関数になるので、ref に入れて、最新のものを呼ぶようにする。
    （useEffect の依存に入れると、描き直すたびにフォームを作り直してしまうため）
  */
  const onConfirmedRef = useRef(onConfirmed);
  useEffect(() => {
    onConfirmedRef.current = onConfirmed;
  }, [onConfirmed]);

  useEffect(() => {
    if (!scriptReady || !containerRef.current || !window.Stripe) return;
    if (!PUBLISHABLE_KEY) {
      // .then の中で表示を変える（useEffect の中で、すぐに状態を変えない。React の決まり）
      void Promise.resolve().then(() => setError("支払いの設定（公開鍵）がありません。管理者にお知らせください。"));
      return;
    }

    let cancelled = false;
    const stripe = window.Stripe(PUBLISHABLE_KEY);
    const checkout = stripe.initCheckoutFormSdk({ clientSecret, appearance: APPEARANCE });
    const form = checkout.createForm({ layout: "expanded" });
    form.mount(containerRef.current);

    checkout.loadActions().then((result) => {
      if (cancelled) return;
      if (result.type !== "success") {
        setError(`支払いフォームを準備できませんでした（${result.error.message}）`);
        return;
      }
      form.on("confirm", async (event) => {
        try {
          await result.actions.confirm({ formConfirmEvent: event });
          onConfirmedRef.current();
        } catch (e) {
          // カードが使えなかった、などの理由は、フォームの中にも表示される
          setError(`支払いを完了できませんでした（${(e as Error).message}）`);
        }
      });
    });

    return () => {
      cancelled = true;
      form.unmount?.();
    };
  }, [scriptReady, clientSecret]);

  return (
    <div>
      {/* Stripe.js の読み込み。onReady は、読み込みが終わったとき（読み込み済みのときも）に呼ばれる */}
      <Script src="https://js.stripe.com/dahlia/stripe.js" onReady={() => setScriptReady(true)} />
      {!scriptReady && (
        <p role="status" className="text-sub">
          支払いフォームを読み込んでいます…
        </p>
      )}
      {/* この枠の中に Stripe のフォーム（iframe）が入る。中の見た目は上の APPEARANCE で決まり、ここの CSS は届かない */}
      <div ref={containerRef} data-testid="checkout-form" className="min-h-40" />
      {error && (
        // Notice の error は、自動で role="alert"（読み上げソフトがすぐに読む）になる
        <Notice kind="error" className="mt-3">
          <p>{error}</p>
        </Notice>
      )}
    </div>
  );
}
