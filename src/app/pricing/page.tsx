/*
  ================================================================
  /pricing：料金プランと支払い
  ================================================================
  docs/spec/04-billing.md の1章（プラン）と 4-1（購入）。
  見出し・「無料と有料でできること」の表・注意書きは、だれが見ても同じなので、サーバー側で作ります（静的なページ）。
  プランの申し込み・支払いフォーム・今のプランの表示は、ログイン状態で変わるので、ブラウザ側の部品（PricingScreen）です。

  見た目は docs/design/guidelines.md に合わせ、共通の部品（PageHeader・Card）を使います。
*/

import { PricingScreen } from "./PricingScreen";
import { Card, PageHeader } from "@/components/ui/Card";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/pricing",
  "料金プラン",
  "基本情報技術者試験 科目B模試の料金プラン。月額プランと3か月パックで、すべての模擬試験・練習と、1問ずつの演習・間違えた問題の解き直しが使えます。無料の範囲だけでも使えます。",
);

/**
 * 無料と有料でできることの比較（04-billing.md 1章の表から、主なものを抜き出したもの）。
 * free・premium は true＝できる、false＝できない、文字＝条件つきでできる（その文字を表に出す）。
 */
const FEATURES: { label: string; free: boolean | string; premium: boolean | string }[] = [
  { label: "模擬試験 第1回・練習 第1〜3回", free: true, premium: true },
  { label: "採点結果と解説", free: true, premium: true },
  { label: "そのほかの模擬試験・練習", free: false, premium: true },
  { label: "1問ずつモード（分野・難易度で絞り込み）", free: false, premium: true },
  { label: "間違えた問題の解き直し", free: false, premium: true },
  { label: "マイページの成績（結果の保存）", free: "直近1回", premium: "全履歴・苦手分野" },
];

/**
 * 表の「できる／できない」の印。
 * 色だけで伝えないよう、記号（◯・—）に加えて、読み上げソフト向けの文字（できる・できない）も付ける。
 * sr-only ＝ 画面には出さず、読み上げソフトにだけ伝えるクラス。
 *
 * @param props.ok できるなら true、できないなら false、条件つきならその説明の文字
 */
function Mark({ ok }: { ok: boolean | string }) {
  if (typeof ok === "string") return <span className="text-xs sm:text-sm">{ok}</span>;
  return ok ? (
    <>
      <span aria-hidden="true" className="text-lg font-bold text-ok">
        ◯
      </span>
      <span className="sr-only">できる</span>
    </>
  ) : (
    <>
      <span aria-hidden="true" className="text-sub">
        —
      </span>
      <span className="sr-only">できない</span>
    </>
  );
}

/** 料金ページ */
export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="料金プラン"
        description="有料プランにすると、すべての模擬試験・練習と、1問ずつモード・間違えた問題の解き直しが使えます。"
      />

      {/* プランの選び方・申し込み・支払い（ログイン状態で変わる部分） */}
      <PricingScreen />

      <section aria-labelledby="features-heading" className="mb-8">
        <h2 id="features-heading" className="mb-3 text-lg font-bold text-navy">
          無料と有料でできること
        </h2>
        <Card className="overflow-x-auto !p-0">
          <table className="w-full border-collapse text-sm sm:text-base">
            <thead>
              <tr className="border-b-2 border-line bg-bg">
                <th scope="col" className="p-3 text-left">
                  できること
                </th>
                <th scope="col" className="w-20 p-3 text-center sm:w-28">
                  無料
                </th>
                <th scope="col" className="w-20 p-3 text-center sm:w-28">
                  🔒 有料
                </th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((f) => (
                <tr key={f.label} className="border-b border-line last:border-0">
                  {/* scope="row" ＝ この行の見出しのセル。読み上げソフトが「どの行の値か」を伝えられる */}
                  <th scope="row" className="p-3 text-left font-normal">
                    {f.label}
                  </th>
                  <td className="p-3 text-center">
                    <Mark ok={f.free} />
                  </td>
                  <td className="p-3 text-center">
                    <Mark ok={f.premium} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section aria-labelledby="notes-heading" className="text-sm text-sub">
        <h2 id="notes-heading" className="mb-2 text-lg font-bold text-navy">
          お支払いについて
        </h2>
        <ul className="mb-4 list-disc space-y-1 pl-5">
          <li>価格はすべて税込です。お支払いはクレジットカードで、決済会社 Stripe の画面を通して行います。</li>
          <li>3か月パックは、期限が近づくと、メールでお知らせします。</li>
        </ul>
        {/*
          解約・返金の条件と、利用規約・特定商取引法の表記へのリンクは、プランの選択のすぐ下
          （PricingScreen の中の PurchaseTerms）に出しています。同じ内容を2か所に書くと、
          片方だけ直して食い違うおそれがあるので、ここには書きません（M6）。
        */}
      </section>
    </main>
  );
}
