/*
  ================================================================
  PurchaseTerms：「解約・返金について」の要約と、利用規約・特定商取引法の表記へのリンク
  ================================================================
  docs/spec/07-legal.md の4章「料金ページの支払いフォームの近くに、利用規約・特定商取引法の表記への
  リンクと『解約・返金について』の要約」を表示する部品です。料金ページ（PricingScreen）の、
  プランの選択の下と、支払いフォームを表示している画面の両方で使います。

  ■ なぜ支払いフォームの近くに置くのか
    特定商取引法では、ネットでの申し込みの「最後の確認の画面」で、解約や返金の条件などを
    分かりやすく表示することが求められています（いわゆる「最終確認画面」の表示）。
    法務ページに書いてあるだけでは、申し込む人の目に入りにくいため、申し込む場所のすぐ近くにも要約を出します。

  ■ 内容は特定商取引法の表記とそろえる
    内容は src/app/legal/tokushoho/page.tsx の「返品・キャンセル」と同じ内容（その要約）です。
    言い回しは、法務ページはていねいな書き方（「お受けしておりません」など）、この部品は画面の文言に合わせた
    やさしい書き方（「お受けしていません」など）にしているので、文はまったく同じではありません。
    2か所で言っていることが食い違うと、どちらが正しいのか分からなくなり、トラブルのもとになるためです。
    片方の内容（条件）を変えたら、もう片方も変えます。
    料金の数字は shared/billing.ts の PLAN_PRICES（Stripe に登録する価格と同じ値）から作り、
    「1,200円」の形にするのは shared/money.ts の formatYen です（どの画面でも同じ書式にするため）。
    数字を手で書くと、価格を変えたときに直し忘れるおそれがあるためです。

  リンクは新しいタブで開きます（NewTabLink.tsx）。支払いフォームを表示したまま規約を読めるようにするためです。
*/

import { useId } from "react";

import { PLAN_PRICES } from "../../../shared/billing";
import { formatYen } from "../../../shared/money";
import { NewTabLink } from "./NewTabLink";

/**
 * 「解約・返金について」の要約とリンク。
 *
 * @param props.headingLevel 見出しの段階。置く場所の見出しの順番に合わせる
 *   （ページの中のまとまりとして置くなら "h2"、カードの中〈h2 の下〉に置くなら "h3"）。
 *   見出しの段階を飛ばすと、読み上げソフトで見出しをたどる人が、ページの組み立てを取り違えるためです。
 * @param props.className 外側の枠に足すクラス（余白・枠線など、置く場所に合わせる）
 */
export function PurchaseTerms({
  headingLevel = "h2",
  className = "",
}: {
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  /*
    useId ＝ React が、画面の中で重ならない id を作ってくれるしくみです。
    同じ部品をいくつ置いても id がぶつからず、aria-labelledby などで正しく結べます。
  */
  const headingId = useId();
  const noteId = useId();
  const Heading = headingLevel;

  /*
    注意：JSX の文字の途中で改行すると、改行の所に半角スペースが入ります（英語の単語の区切りのため）。
    日本語の文の途中に空白が入らないよう、1つの文は1行に書いています。
  */

  return (
    <section aria-labelledby={headingId} className={`text-sm ${className}`} data-testid="purchase-terms">
      <Heading
        id={headingId}
        className={headingLevel === "h2" ? "mb-2 text-lg font-bold text-navy" : "mb-2 font-bold text-navy"}
      >
        解約・返金について
      </Heading>
      <ul className="mb-3 list-disc space-y-1 pl-5">
        <li>
          月額プラン（{formatYen(PLAN_PRICES.monthly)}／月）は、いつでも解約できます。解約後も次の更新日の前日まで使え、次の更新日以降は料金がかかりません。
        </li>
        <li>3か月パック（{formatYen(PLAN_PRICES.pass)}）は自動では更新されないため、解約の手続きは必要ありません。</li>
        <li>
          デジタルコンテンツという性質上、購入後の返金は、原則としてお受けしていません。ただし、二重に決済された場合など、当方の不具合による場合は返金します。
        </li>
      </ul>
      <p>
        くわしくは、
        <NewTabLink href="/legal/terms" noteId={noteId}>
          利用規約
        </NewTabLink>
        と
        <NewTabLink href="/legal/tokushoho" noteId={noteId}>
          特定商取引法に基づく表記
        </NewTabLink>
        に書いています。
        {/* この文の id を、上の2つのリンクの aria-describedby で指している */}
        <span id={noteId} className="text-sub">
          （リンクは新しいタブで開きます）
        </span>
      </p>
    </section>
  );
}
