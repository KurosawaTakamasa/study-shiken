/*
  ================================================================
  /pricing：料金プランと支払い
  ================================================================
  docs/spec/04-billing.md の1章（プラン）と 4-1（購入）。
  上半分のプランの説明は、だれが見ても同じなので、サーバー側で作ります（静的なページ）。
  申し込み・支払いフォーム・今のプランの表示は、ログイン状態で変わるので、ブラウザ側の部品（PricingScreen）です。
*/

import { PricingScreen } from "./PricingScreen";

export const metadata = { title: "料金プラン" };

/** 無料と有料でできることの比較（04-billing.md 1章の表から、主なものを抜き出したもの） */
const FEATURES: { label: string; free: string; premium: string }[] = [
  { label: "模擬試験 第1回・練習 第1〜3回", free: "○", premium: "○" },
  { label: "そのほかの模擬試験・練習", free: "—", premium: "○" },
  { label: "1問ずつモード・間違えた問題の解き直し", free: "—", premium: "○" },
  { label: "採点結果と解説", free: "○", premium: "○" },
];

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-navy">料金プラン</h1>
      <p className="mb-6 text-sub">有料プランにすると、すべての模擬試験・練習と、1問ずつモードが使えます。</p>

      <table className="mb-8 w-full border-collapse rounded-md bg-paper text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="p-2 text-left font-normal text-sub">できること</th>
            <th className="p-2 font-normal text-sub">無料</th>
            <th className="p-2 font-normal text-sub">有料</th>
          </tr>
        </thead>
        <tbody>
          {FEATURES.map((f) => (
            <tr key={f.label} className="border-b border-line last:border-0">
              <td className="p-2">{f.label}</td>
              <td className="p-2 text-center">{f.free}</td>
              <td className="p-2 text-center">{f.premium}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <PricingScreen />
    </main>
  );
}
