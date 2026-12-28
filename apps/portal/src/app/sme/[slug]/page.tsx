import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader, Card } from "@study-shiken/ui/Card";
import { buttonClass } from "@study-shiken/ui/Button";
import { Icon } from "@study-shiken/ui/icons";
import { Tile } from "../Tile";
import { TrendBars } from "../TrendBars";
import { subjectTrend } from "@/lib/sme-trend";
import { publicPage } from "@/lib/seo";
import { SME_ARTICLES } from "@/lib/sme-articles";
import { subjects } from "@/lib/sme-catalog.json";

type Props = { params: Promise<{ slug: string }> };
const guides: Record<string, string> = {
  keizai:
    "需要と供給のグラフでは、曲線自体が移動するのか、同じ曲線上で点が動くのかを先に判断しましょう。次に均衡価格と取引量の変化を読み取ります。",
  zaimu:
    "計算を始める前に、求める値と単位を書き出します。利益とキャッシュフローを区別し、減価償却費をどの段階で調整したか確認しましょう。",
  keiei:
    "経営戦略・組織論・マーケティングに分け、選択肢のどの語句を変えると正しくなるか説明してみましょう。",
  unei: "生産管理は工程の流れを図にし、店舗管理は売場の具体例に置き換えます。計算では、時間当たりの数量と一個当たりの時間を区別します。",
  houmu:
    "制度ごとに、誰が、いつまでに、どんな手続きをするかを整理しましょう。法改正があった制度は、いつの時点のルールかを必ず添えておきます。",
  joho: "用語の暗記に加えて、データがどこからどこへ流れるかを図にします。データベースの設問では小さな表で処理結果を確かめましょう。",
  chusho:
    "統計は調査年と比較対象を、政策は支援の対象者と利用条件を対にして覚えます。数値は最新の白書で確かめましょう。",
};

export function generateStaticParams() {
  return subjects.map(({ id }) => ({ slug: id }));
}

function lookup(slug: string) {
  const subject = subjects.find((x) => x.id === slug);
  if (!subject) notFound();
  return subject;
}

export async function generateMetadata({ params }: Props) {
  const { id, name } = lookup((await params).slug);
  return publicPage(
    "/sme/" + id,
    "診断士 " + name + " 練習問題",
    "中小企業診断士第1次試験「" + name + "」の練習問題500問を、解説つきで無料で解けます。20年分の試験を集計した、よく出る分野と勉強の進め方も紹介します。",
  );
}

/** 科目別のページ（よく出る分野と、練習への入口） */
export default async function Guide({ params }: Props) {
  const { id, name, minutes, topics } = lookup((await params).slug);
  const trend = subjectTrend(id);
  const articles = SME_ARTICLES.filter((a) => a.subject === id);
  const chip = "rounded-full bg-brand-accent/15 px-3 py-1 text-brand-accent-ink";
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name, href: "/sme/" + id },
        ]}
      />
      <div className="mt-6">
        <PageHeader eyebrow="中小企業診断士 第1次試験" title={name + "の練習問題"} description={guides[id]} />
      </div>
      <Card className="mb-6">
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          <span className={chip}>本試験 {minutes}分</span>
          <span className={chip}>練習500問</span>
          <span className={chip}>全問に解説</span>
        </div>
        <p className="mt-3 leading-7 text-ink">練習第1回では{topics}などを扱います。</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <a className={buttonClass("primary", "lg")} href={"/sme/study?subject=" + id}>
            {name}の練習を始める
          </a>
          <a className={buttonClass("secondary", "lg")} href={"/sme/study?subject=" + id + "&mock=1"}>
            模擬試験の形で解く
          </a>
        </div>
      </Card>
      <p className="rounded-xl border border-l-4 border-line border-l-brand-accent bg-paper p-4 leading-7 text-ink">
        練習第1回（50問）は登録不要です。全問の利用には
        <a className="font-bold underline" href={"/login?next=/sme/" + id}>
          無料登録・ログイン
        </a>
        が必要です。
      </p>
      <section aria-labelledby="trend" className="mt-10">
        <h2 id="trend" className="section-title mb-3">
          よく出る分野
        </h2>
        <Card>
          <p className="mb-4 text-sm leading-6 text-sub">
            2007〜2026年度の本試験{trend.total}問を、このサイトの分類で数えました（設問ごとに1問。2023年度の再試験を含みます）。
          </p>
          <TrendBars fields={trend.fields} max={trend.fields[0].share} />
        </Card>
      </section>
      {articles.length > 0 && (
        <section aria-labelledby="articles" className="mt-10">
          <h2 id="articles" className="section-title mb-3">
            {name}の論点を例題で学ぶ
          </h2>
          <div className="grid gap-3">
            {articles.map((a) => (
              <Tile key={a.slug} href={"/sme/articles/" + a.slug} badge={<Icon name="article" size={20} />} title={a.heading} meta={a.kind} />
            ))}
          </div>
        </section>
      )}
      <section aria-labelledby="others" className="mt-10">
        <h2 id="others" className="section-title mb-3">
          ほかの科目
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {subjects
            .filter((s) => s.id !== id)
            .map((s) => (
              <Tile key={s.id} href={"/sme/" + s.id} title={s.name} meta={"500問・本試験 " + s.minutes + "分"} />
            ))}
        </div>
      </section>
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <Tile plain href="/sme" badge={<Icon name="home" size={20} />} title="全科目の一覧に戻る" meta="中小企業診断士のトップ" />
        <Tile
          href="/sme/articles/shutsudai-keikou"
          badge={<Icon name="article" size={20} />}
          title="7科目の出題傾向を20年分で比べる"
          meta="試験対策記事"
        />
      </div>
    </main>
  );
}
