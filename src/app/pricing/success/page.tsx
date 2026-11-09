/*
  ================================================================
  /pricing/success：支払いのあとの画面
  ================================================================
  docs/spec/04-billing.md 4-1 の4。
  有料になるのは、Stripe からの通知（Webhook）をサーバーが受け取ったときだけです。
  この画面を開いただけでは有料になりません（URL はだれでも開けるため）。
  通知が届いて権利が反映されるまで、数秒おきに確かめて表示します（SuccessScreen）。
*/

import { SuccessScreen } from "./SuccessScreen";

export const metadata = { title: "お支払いありがとうございます" };

export default function PricingSuccessPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="mb-4 text-2xl font-bold text-navy">お支払いありがとうございます</h1>
      <SuccessScreen />
    </main>
  );
}
