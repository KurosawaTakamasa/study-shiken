import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader, Card } from "@study-shiken/ui/Card";
import { buttonClass } from "@study-shiken/ui/Button";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { publicPage } from "@/lib/seo";
import { subjects } from "@/lib/sme-catalog.json";
import { Tile } from "../Tile";
export const metadata = publicPage(
  "/sme/articles",
  "中小企業診断士の勉強法と過去問の使い方",
  "中小企業診断士第1次試験の7科目をどう勉強するか。1週間の学習例、年度別過去問の復習手順、企業経営理論の選択肢を読み分ける例題を紹介します。",
);
const tips: Record<string, string> = {
  keizai:
    "縦軸に価格、横軸に数量を書き、需要が増えた場合と供給が減った場合を描き比べます。価格が上がる点は同じでも、取引量が逆方向に動く理由を説明できれば次に進みます。",
  zaimu:
    "売上高100万円、変動費60万円、固定費30万円なら、限界利益率は40％。損益分岐点売上高は30万円÷0.4で75万円です。最後に75万円から変動費45万円と固定費を引き、利益がゼロになるか確認しましょう。",
  keiei:
    "戦略の名前を隠し、選択肢に登場する製品と顧客がそれぞれ既存か新規かに印を付けます。下の例題で試せます。",
  unei: "工程ごとの処理能力を同じ時間単位に直します。直列の工程で毎時30個、20個、40個なら、毎時20個の工程から改善する理由を考えます。",
  houmu:
    "事例に出てくる当事者を図にして、誰が誰に何を請求するのかを書きます。古い問題を復習するときは、出題当時の制度と区別してメモします。",
  joho: "顧客表と注文表を紙に3行ずつ作り、注文のない顧客を1人入れます。内部結合と左外部結合で残る行の違いを手で追いましょう。",
  chusho:
    "統計のグラフでは調査年、対象、分母の3点を確認します。企業数の割合と従業者数の割合を入れ替えたら、説明はどう変わるでしょうか。",
};
const toc = [
  ["week", "最初の1週間の進め方", "7科目の学習計画"],
  ["past", "年度別過去問の復習手順", "過去問の使い方"],
  ["strategy", "企業経営理論の例題", "市場開拓と製品開発"],
] as const;
const LINK =
  "font-bold text-navy underline underline-offset-4 hover:no-underline";

function Article({
  id,
  no,
  title,
  children,
}: {
  id: string;
  no: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card as="article" className="mb-8 scroll-mt-24">
      <div id={id} className="scroll-mt-24" />
      <p className="text-xs font-bold tracking-wide text-brand-accent-ink">
        記事 {no}
      </p>
      <h2 className="mt-1 mb-4 text-xl leading-snug font-bold text-ink sm:text-2xl">
        {title}
      </h2>
      <div className="space-y-4 leading-8 text-ink">{children}</div>
    </Card>
  );
}

export default function Articles() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name: "試験対策記事", href: "/sme/articles" },
        ]}
      />
      <div className="mt-6">
        <PageHeader
          eyebrow="中小企業診断士 第1次試験"
          title="試験対策記事：勉強法と過去問の使い方"
          description="7科目の始め方、年度別過去問の復習手順、企業経営理論の例題を紹介します。読んだらそのまま演習に進めます。"
        />
      </div>
      <nav aria-label="記事一覧" className="mb-10 grid gap-3 sm:grid-cols-3">
        {toc.map(([id, title, meta], i) => (
          <Tile
            key={id}
            plain
            href={"#" + id}
            badge={i + 1}
            title={title}
            meta={meta}
          />
        ))}
      </nav>

      <Article
        id="week"
        no={1}
        title="7科目はどれから始める？ 最初の1週間の使い方"
      >
        <p>
          初めの1週間は、1日1科目ずつ5問を解いてみましょう。正解した問題も、根拠を言えなければ「迷った」と記録します。5問中4問正解でも、3問が勘なら、確信を持って解けたのは1問です。
        </p>
        <ol className="grid gap-3">
          {subjects.map((s, i) => (
            <li key={s.id} className="rounded-xl border border-line bg-bg p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="rounded-full bg-brand-accent/15 px-3 py-0.5 text-sm font-bold text-brand-accent-ink tabular-nums">
                  {i + 1}日目
                </span>
                <Link href={"/sme/" + s.id} className={LINK}>
                  {s.name}
                </Link>
              </div>
              <p className="mt-2 text-[15px] leading-7 text-ink">
                {tips[s.id]}
              </p>
            </li>
          ))}
        </ol>
        <p>
          2週目は「迷った」「間違えた」が多い2科目に各2日、残る3日は他の5科目の復習に充てます。初週の5問は学習時間の配分を決めるための目安です。
        </p>
        <a href={"/sme#practice"} className={buttonClass("primary", "lg")}>
          科目を選んで練習する
        </a>
      </Article>

      <Article
        id="past"
        no={2}
        title="年度別過去問の使い方。答えを覚えた後に何を復習するか"
      >
        <p>
          まず
          <Link href="/sme/2026" className={LINK}>
            2026年度の過去問
          </Link>
          で1科目を選びます。採点前に迷った選択肢を二つ書き、片方を消した理由を一言残してください。「正しいもの」と「最も不適切なもの」の読み違いも、知識不足とは分けて記録します。
        </p>
        <div className="rounded-xl border-l-4 border-brand-accent bg-bg p-4">
          <p className="text-sm font-bold text-brand-accent-ink">
            復習メモの例
          </p>
          <p className="mt-1">
            財務・会計で答えが10倍になった場合、式が正しくても千円と万円の換算を間違えた可能性があります。「単位に注意」より「式を書く前に金額を万円に揃える」と書く方が、次の問題で実行しやすくなります。
          </p>
        </div>
        <p>
          翌日は間違えた問題だけを解き直し、数日後に
          <Link href="/sme/2025" className={LINK}>
            2025年度の同じ科目
          </Link>
          でその手順を試します。制度や統計が異なる年度では、設問が指定する時点を先に確認します。2026年度は登録不要で、ほかの年度は無料ログインで解けます。
        </p>
        <a
          href={"/sme/study?year=2026"}
          className={buttonClass("primary", "lg")}
        >
          2026年度の過去問を解く
        </a>
      </Article>

      <Article
        id="strategy"
        no={3}
        title="企業経営理論の例題。「市場開拓」と「製品開発」を見分ける"
      >
        <div className="rounded-xl border border-line bg-bg p-4">
          <p className="text-sm font-bold text-brand-accent-ink">例題</p>
          <p className="mt-1">
            地元の飲食店に業務用コーヒー豆を販売する会社が、同じ豆を同じ仕様で、初めてホテル向けに販売します。ここでは飲食店とホテルを別の市場とします。アンゾフの成長マトリクスでは、どの戦略に当たるでしょうか。
          </p>
        </div>
        <details className="group rounded-xl border border-line p-4 open:bg-bg">
          <summary className="cursor-pointer font-bold text-navy">
            答えと考え方を読む
          </summary>
          <p className="mt-3">
            答えは<strong>市場開拓</strong>
            です。豆は既存製品で、ホテルは新しい市場です。「初めて」という言葉が何にかかるかを追うと、変わったのは販売先だと分かります。
          </p>
          <p className="mt-3">
            今度は従来の飲食店向けに新しくコーヒーゼリーを開発したとします。市場が既存で製品が新しいので製品開発です。新しいゼリーを新市場のホテルに売る場合は多角化、従来の豆を既存市場でさらに売る場合は市場浸透に当たります。
          </p>
        </details>
        <Link href="/sme/keiei" className={buttonClass("primary", "lg")}>
          企業経営理論の練習問題と年度別過去問へ
        </Link>
      </Article>

      <a href={"/sme"} className={LINK}>
        中小企業診断士のトップに戻る
      </a>
    </main>
  );
}
