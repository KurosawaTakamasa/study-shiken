import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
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
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name: label, href: "/sme/" + slug },
        ]}
      />
      <p className="mt-8 font-bold text-sub">中小企業診断士 第1次試験</p>
      <h1 className="my-3 text-2xl font-bold text-navy">
        {label}の過去問{!year && "・練習問題"}
      </h1>
      {"sets" in item ? (
        <p>
          {item.name}の全7科目、計{item.sets.reduce((a, b) => a + b.count, 0)}
          問です。科目ごとに主な出題分野を確認し、解きたい科目を選んでください。制度や統計は出題当時のものです。
        </p>
      ) : (
        <>
          <p>{guides[slug]}</p>
          <p className="my-4">
            試験時間の目安は{item.minutes}分。練習第1回では{item.topics}
            などを扱います。
          </p>
          <a
            className="inline-block rounded-lg bg-navy px-5 py-3 font-bold text-white"
            href={"/sme?subject=" + slug}
          >
            {label}の練習を始める
          </a>
        </>
      )}
      <p className="my-5 rounded-lg bg-bg p-4">
        各科目の練習第1回（50問）と2026年度の過去問は登録不要です。全問の利用には
        <a className="underline" href={"/login?next=/sme/" + slug}>
          無料登録・ログイン
        </a>
        が必要です。
      </p>
      <h2 className="mb-2 text-xl font-bold">
        {year ? "科目別" : "年度別"}の問題数と出題分野
      </h2>
      <ul>
        {rows.map(({ s, y }) => {
          const set = y.sets.find((x) => x.id === s.id)!;
          const name = year
            ? s.name
            : y.id.slice(0, 4) + "年度（" + y.name + "）";
          return (
            <li key={s.id + y.id} className="border-b border-line py-4">
              <a
                className="font-bold text-navy underline"
                href={"/sme/" + (year ? s.id : y.id)}
              >
                {name}
              </a>{" "}
              · {set.count}問
              <p className="my-2 text-sm text-sub">{set.topics}</p>
              <a
                className="font-bold underline"
                href={`/sme?year=${y.id}&subject=${s.id}`}
              >
                {name}を解く →
              </a>{" "}
              {y.id === "2026" ? "登録不要" : "要ログイン"}
            </li>
          );
        })}
      </ul>
      {/* /sme は HTML を返す Route Handler のため通常のページ遷移を使う。 */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="my-6 inline-block underline" href="/sme">
        全科目・年度の一覧に戻る
      </a>
      <Link className="text-navy underline" href="/sme/articles">
        中小企業診断士の勉強法と過去問の復習手順
      </Link>
    </main>
  );
}
