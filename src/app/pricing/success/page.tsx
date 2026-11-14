/*
  ================================================================
  /pricing/success：支払いのあとの画面
  ================================================================
  docs/spec/04-billing.md 4-1 の4。
  有料になるのは、Stripe からの通知（Webhook）をサーバーが受け取ったときだけです。
  この画面を開いただけでは有料になりません（URL はだれでも開けるため）。
  通知が届いて権利が反映されるまで、数秒おきに確かめて表示します（SuccessScreen）。
  見出しは、どの画面も共通の部品 PageHeader で作ります（docs/design/guidelines.md）。
*/

import { SuccessScreen } from "./SuccessScreen";
import { PageHeader } from "@/components/ui/Card";
import { NOINDEX } from "@/lib/seo";

// 支払いのあとの画面は、検索に出さない（src/lib/seo.ts）
export const metadata = { title: "お支払いありがとうございます", robots: NOINDEX };

/** 支払いのあとのページ */
export default function PricingSuccessPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title="お支払いありがとうございます" />
      <SuccessScreen />
    </main>
  );
}
