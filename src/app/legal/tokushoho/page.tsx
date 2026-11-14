/*
  ================================================================
  /legal/tokushoho：特定商取引法に基づく表記
  ================================================================
  docs/spec/07-legal.md の1章。
  特定商取引法（とくていしょうとりひきほう）＝ インターネットでの販売などで、
  売る人がだれか・値段・支払い方・返品のきまりなどを、買う人に分かるように表示することを求める法律です。
  有料プランを売るので、この表示が必要です。

  所在地と電話番号は「請求があれば遅滞なく開示する」という書き方にしています（要確認事項 Q3）。
  個人で運営する場合に、自宅の住所を常に公開しないための、よく使われる書き方です。
  運営者の氏名・問い合わせ先・制定日は src/lib/brand.ts（2026-11-10 開発者が決定）。
*/

import { PLAN_PRICES } from "../../../../shared/billing";
import { formatYen } from "../../../../shared/money";
import { LegalPage } from "@/components/legal/LegalPage";
import { CONTACT_EMAIL, LEGAL_ESTABLISHED, OPERATOR_NAME } from "@/lib/brand";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（src/lib/seo.ts）
export const metadata = publicPage("/legal/tokushoho", "特定商取引法に基づく表記", "基本情報技術者試験 科目B模試（スタディしけん）の、特定商取引法に基づく表記です。");

/** 表の行（項目名と内容） */
const ROWS: { label: string; value: React.ReactNode }[] = [
  { label: "販売事業者", value: OPERATOR_NAME },
  { label: "運営責任者", value: OPERATOR_NAME },
  {
    label: "所在地",
    value: "請求があった場合は、遅滞なく開示します。下記のメールアドレスまでご連絡ください。",
  },
  {
    label: "電話番号",
    value: "請求があった場合は、遅滞なく開示します。下記のメールアドレスまでご連絡ください。",
  },
  { label: "メールアドレス", value: <a href={`mailto:${CONTACT_EMAIL}`} className="text-navy underline underline-offset-4 hover:no-underline">{CONTACT_EMAIL}</a> },
  {
    label: "販売価格",
    value: (
      <>
        月額プラン：{formatYen(PLAN_PRICES.monthly)}（税込）／月
        <br />
        3か月パック：{formatYen(PLAN_PRICES.pass)}（税込）／90日間
      </>
    ),
  },
  { label: "商品代金以外の必要料金", value: "インターネットの接続料金・通信料金は、お客様のご負担となります。" },
  { label: "支払方法", value: "クレジットカード（決済は Stripe, Inc. のサービスを利用しています）" },
  {
    label: "支払時期",
    value: (
      <>
        月額プラン：お申し込みの時と、以後毎月の更新日
        <br />
        3か月パック：ご購入の時
      </>
    ),
  },
  { label: "サービスの提供時期", value: "決済が完了した後、すぐにご利用いただけます。" },
  {
    label: "返品・キャンセル",
    value: (
      <>
        デジタルコンテンツという性質上、ご購入後の返金は、原則としてお受けしておりません。
        ただし、二重に決済された場合など、当方の不具合による場合は返金いたします。
        <br />
        月額プランは、いつでも解約できます。解約後も次の更新日の前日まではご利用いただけ、次の更新日以降は料金がかかりません。
        <br />
        3か月パックは自動では更新されないため、解約の手続きは必要ありません。
      </>
    ),
  },
  { label: "動作環境", value: "最新版の Google Chrome、Microsoft Edge、Safari" },
];

/** 特定商取引法に基づく表記のページ */
export default function TokushohoPage() {
  return (
    <LegalPage title="特定商取引法に基づく表記" updated={`制定日：${LEGAL_ESTABLISHED}`}>
      {/*
        <dl> ＝ 「用語と、その説明」の組を並べる HTML の要素。読み上げソフトにも、項目名と内容の組として伝わる。
        広い画面では項目名を左に、スマホ幅では項目名の下に内容を出す。
      */}
      <dl className="divide-y divide-line">
        {ROWS.map((r) => (
          <div key={r.label} className="py-3 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4">
            <dt className="font-bold text-navy">{r.label}</dt>
            <dd className="mt-1 sm:mt-0">{r.value}</dd>
          </div>
        ))}
      </dl>
    </LegalPage>
  );
}
