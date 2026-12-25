import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader, Card } from "@study-shiken/ui/Card";
import { buttonClass } from "@study-shiken/ui/Button";
import { Icon } from "@study-shiken/ui/icons";
import { Tile } from "../Tile";
import { publicPage } from "@/lib/seo";
import { subjects, years } from "@/lib/sme-catalog.json";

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
    "制度ごとに、誰が、いつまでに、どんな手続きをするかを整理しましょう。古い過去問は出題時点と現在の制度の違いにも注意してください。",
  joho: "用語の暗記に加えて、データがどこからどこへ流れるかを図にします。データベースの設問では小さな表で処理結果を確かめましょう。",
  chusho:
    "統計は調査年と比較対象を、政策は支援の対象者と利用条件を対にして覚えます。過去の数値や制度は出題当時のものです。",
};

export function generateStaticParams() {
  return [...subjects, ...years].map(({ id }) => ({ slug: id }));
}

function lookup(slug: string) {
  const item = [...subjects, ...years].find((x) => x.id === slug);
  if (!item) notFound();
  const label =
    "sets" in item
      ? slug.slice(0, 4) + "年度" + (slug.endsWith("r") ? "再試験" : "")
      : item.name;
  return { item, label };
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const { item, label } = lookup(slug);
  const detail =
    "sets" in item
      ? item.name +
        "の7科目・全" +
        item.sets.reduce((a, b) => a + b.count, 0) +
        "問を科目別に掲載"
      : "練習500問と2007〜2026年度の過去問を収録";
  return publicPage(
    "/sme/" + slug,
    "診断士 " + label + " 過去問",
    "中小企業診断士第1次試験「" +
      label +
      "」。" +
      detail +
      "。科目ごとの問題数と出題分野を確認して解説付きの演習に進めます。",
  );
}

export default async function Guide({ params }: Props) {
  const { slug } = await params;
  const { item, label } = lookup(slug);
  const year = "sets" in item ? item : null;
  const rows = year
    ? subjects.map((s) => ({ s, y: year }))
    : years.map((y) => ({ s: subjects.find((s) => s.id === slug)!, y }));
  const total = year ? year.sets.reduce((a, b) => a + b.count, 0) : 0;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name: label, href: "/sme/" + slug },
        ]}
      />
      <div className="mt-6">
        <PageHeader
          eyebrow="中小企業診断士 第1次試験"
          title={label + "の過去問" + (year ? "" : "・練習問題")}
          description={
            year
              ? year.name +
                "の全7科目、計" +
                total +
                "問です。科目ごとに主な出題分野を確認し、解きたい科目を選んでください。制度や統計は出題当時のものです。"
              : guides[slug]
          }
        />
      </div>
      {!year && "minutes" in item && (
        <Card className="mb-6">
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full bg-brand-accent/15 px-3 py-1 text-brand-accent-ink">
              本試験 {item.minutes}分
            </span>
            <span className="rounded-full bg-brand-accent/15 px-3 py-1 text-brand-accent-ink">
              練習500問
            </span>
            <span className="rounded-full bg-brand-accent/15 px-3 py-1 text-brand-accent-ink">
              過去問 {years.length}回分
            </span>
          </div>
          <p className="mt-3 leading-7 text-ink">
            練習第1回では{item.topics}などを扱います。
          </p>
          <a
            className={buttonClass("primary", "lg", "mt-4")}
            href={"/sme/study?subject=" + slug}
          >
            {label}の練習を始める
          </a>
        </Card>
      )}
      <p className="rounded-xl border border-l-4 border-line border-l-brand-accent bg-paper p-4 leading-7 text-ink">
        各科目の練習第1回（50問）と2026年度の過去問は登録不要です。全問の利用には
        <a className="font-bold underline" href={"/login?next=/sme/" + slug}>
          無料登録・ログイン
        </a>
        が必要です。
      </p>
      <h2 className="section-title mt-10 mb-3">
        {year ? "科目別" : "年度別"}の問題数と出題分野
      </h2>
      <ul className="grid gap-3">
        {rows.map(({ s, y }, i) => {
          const set = y.sets.find((x) => x.id === s.id)!;
          const name = year
            ? s.name
            : y.id.slice(0, 4) + "年度（" + y.name + "）";
          const free = y.id === "2026";
          return (
            <li
              key={s.id + y.id}
              className="rounded-2xl border border-line bg-paper p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent/15 text-sm font-bold text-brand-accent-ink tabular-nums">
                  {year ? i + 1 : y.id.slice(2, 4)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link
                      className="font-bold text-ink underline-offset-4 hover:underline"
                      href={"/sme/" + (year ? s.id : y.id)}
                    >
                      {name}
                    </Link>
                    <span className="text-sm text-sub">{set.count}問</span>
                    <span
                      className={
                        "rounded-full px-2 py-0.5 text-xs font-bold " +
                        (free ? "bg-ok/15 text-ok" : "bg-line/60 text-sub")
                      }
                    >
                      {free ? "登録不要" : "要ログイン"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-sub">
                    {set.topics}
                  </p>
                </div>
              </div>
              <a
                className={buttonClass(
                  "secondary",
                  "md",
                  "mt-3 w-full sm:w-auto",
                )}
                href={`/sme/study?year=${y.id}&subject=${s.id}`}
              >
                {name}を解く →
              </a>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <Tile
          plain
          href="/sme"
          badge={<Icon name="home" size={20} />}
          title="全科目・年度の一覧に戻る"
          meta="中小企業診断士のトップ"
        />
        <Tile
          href="/sme/articles"
          badge={<Icon name="article" size={20} />}
          title="勉強法と過去問の復習手順"
          meta="試験対策記事"
        />
      </div>
    </main>
  );
}
