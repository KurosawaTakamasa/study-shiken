/*
  経営情報システムの論点の記事（SQL の結合と集計、稼働率の計算）。
  題名・説明・本文を1か所にまとめ、index.ts がほかの科目の記事と合わせて一覧と本文に渡します。
  SQL の結果は SQLite で実行した値、稼働率は Python で計算した値です。例題の表や数字を変えるときは、計算し直してください。
*/
import Link from "next/link";
import type { ReactNode } from "react";
import { LINK, Section, Table } from "../parts";
import type { TopicArticle } from "./types";

/**
 * SQL の文。長い行は、この枠の中だけを横に動かして読む（ページ全体が横に動くと読みにくいため）。
 *
 * @param props.label 何をする SQL か（読み上げソフトにも伝わる）
 * @param props.code SQL の本文
 */
function Sql({ label, code }: { label: string; code: string }) {
  return (
    <pre tabIndex={0} role="group" aria-label={label} className="overflow-x-auto rounded-xl border border-line bg-bg p-4 text-sm leading-6">
      <code>{code}</code>
    </pre>
  );
}

/**
 * 例題。答えは details で隠し、先に自分で考えられるようにする。
 *
 * @param props.title 例題の見出し
 * @param props.question 問題文
 * @param props.children 答えと考え方
 */
function Example({ title, question, children }: { title: string; question: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="space-y-3 rounded-xl border border-line bg-bg p-4">
        <h3 className="text-sm font-bold text-brand-accent-ink">{title}</h3>
        {question}
      </div>
      <details className="rounded-xl border border-line p-4 open:bg-bg">
        <summary className="cursor-pointer font-bold text-navy">答えと考え方を読む</summary>
        <div className="mt-3 space-y-3">{children}</div>
      </details>
    </>
  );
}

/**
 * 計算式を目立たせる枠。
 *
 * @param props.children 式（1行を1つの p にする）
 */
function Formula({ children }: { children: ReactNode }) {
  return <div className="space-y-1 rounded-xl border-l-4 border-brand-accent bg-bg p-4 font-bold">{children}</div>;
}

/**
 * 構成図の装置1台（四角と名前）。
 *
 * @param props.x 左端
 * @param props.y 上端
 * @param props.name 装置の名前
 */
function Device({ x, y, name }: { x: number; y: number; name: string }) {
  return (
    <>
      <rect x={x} y={y} width={64} height={32} rx={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={x + 32} y={y + 21} textAnchor="middle" fontSize={13} fill="currentColor">
        {name}
      </text>
    </>
  );
}

/** 構成1（APだけ二重化）と構成2（APとDBの組を二重化）の図。線の色は文字の色に合わせ、暗い表示でも読めるようにする */
function ConfigFigure() {
  return (
    <svg
      viewBox="0 0 320 270"
      role="img"
      aria-label="構成1は、並列にした2台のAPの後ろに、1台のDBを直列につないだ形。構成2は、APとDBを直列につないだ組を2つ作り、その2組を並列にした形。"
      className="mx-auto w-full max-w-md text-ink"
    >
      <text x={8} y={18} fontSize={13} fontWeight="bold" fill="currentColor">
        構成1：APだけを並列にする
      </text>
      <path d="M8 76H40M40 50V102M40 50H64M40 102H64M128 50H152M128 102H152M152 50V102M152 76H200M264 76H312" fill="none" stroke="currentColor" strokeWidth={1.5} />
      <Device x={64} y={34} name="AP" />
      <Device x={64} y={86} name="AP" />
      <Device x={200} y={60} name="DB" />
      <text x={8} y={156} fontSize={13} fontWeight="bold" fill="currentColor">
        構成2：APとDBの組を並列にする
      </text>
      <path
        d="M8 214H40M40 188V240M40 188H64M40 240H64M128 188H184M128 240H184M248 188H272M248 240H272M272 188V240M272 214H312"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <Device x={64} y={172} name="AP" />
      <Device x={184} y={172} name="DB" />
      <Device x={64} y={224} name="AP" />
      <Device x={184} y={224} name="DB" />
    </svg>
  );
}

/** 値がないこと（NULL）の表示 */
const NULL = <span className="text-sub">NULL</span>;

export const JOHO: readonly TopicArticle[] = [
  {
    slug: "sql-join",
    title: "SQLの内部結合と外部結合の違いを例題で",
    heading: "SQLの内部結合と左外部結合の違い。集計とHAVINGまで例題で追う",
    description:
      "SQLの内部結合と左外部結合の違いを、顧客と受注の小さな表で1行ずつ確かめます。WHEREとHAVINGの違い、COUNT(*)とCOUNT(列)で件数が変わる理由も、実行結果つきで説明します。",
    kind: "経営情報システムの論点",
    subject: "joho",
    date: "2026-12-28",
    body: {
      toc: [
        ["tables", "例題で使う2つの表"],
        ["join", "内部結合と左外部結合の違い"],
        ["count", "COUNT(*)とCOUNT(列)の違い"],
        ["having", "WHEREとHAVINGの違い"],
        ["example", "結合と集計を合わせた例題"],
        ["mistake", "左外部結合でまちがえやすい点"],
        ["faq", "よくある質問"],
      ],
      faq: [
        {
          q: "右外部結合は、左外部結合と何が違いますか。",
          a: "すべての行を残す表が、JOIN の右側に書いた表になります。表を書く順番を入れ替えれば、左外部結合で同じ行を取り出せます。",
        },
        {
          q: "SUMやAVGは、NULLをどう扱いますか。",
          a: "NULLの行を除いて計算します。たとえば900とNULLの2行なら、AVGは450ではなく900です。対象の値がすべてNULLのとき、SUMとAVGの結果は0ではなくNULLになります。",
        },
        {
          q: "同じ値を1回だけ数えるには、どう書きますか。",
          a: "COUNT(DISTINCT 列名) と書きます。受注表で COUNT(DISTINCT 顧客番号) とすれば、受注の件数ではなく、受注のあった顧客の数が分かります。",
        },
      ],
      content: (
        <>
          <p>
            内部結合は、両方の表で条件に合った行だけを残します。左外部結合は、左の表の行をすべて残し、右の表に相手がいない列をNULL（値がないことを表す印）で埋めます。集計の問題では、このNULLを数えるかどうかで答えが変わります。
          </p>
          <p>
            データベースの分野は、このサイトが2007〜2026年度と2023年度の再試験の過去問を分類した集計で、経営情報システム520問のうち48問を占めています。SQLは、結果の行を自分で書き出せるようになると解きやすくなります。
          </p>

          <Section id="tables" title="例題で使う2つの表">
            <p>ある卸売業者の、顧客表と受注表です。受注106は金額がまだ決まっていないため、NULLが入っています。</p>
            <Table
              caption="顧客表"
              head={["顧客番号", "顧客名"]}
              rows={[
                ["C1", "青木商店"],
                ["C2", "石井食品"],
                ["C3", "上田工業"],
                ["C4", "遠藤物産"],
              ]}
            />
            <Table
              caption="受注表（金額の単位：千円）"
              head={["受注番号", "顧客番号", "金額"]}
              rows={[
                ["101", "C1", "300"],
                ["102", "C1", "500"],
                ["103", "C2", "200"],
                ["104", "C2", "250"],
                ["105", "C3", "900"],
                ["106", "C3", NULL],
              ]}
            />
            <p>C4の遠藤物産には、受注が1件もありません。この顧客が結果に残るかどうかが、結合の種類を見分ける手がかりです。</p>
          </Section>

          <Section id="join" title="内部結合と左外部結合の違い">
            <p>まず、左外部結合の文です。ONの後ろに、どの列どうしが等しい行をつなぐのかを書きます。</p>
            <Sql
              label="顧客表と受注表を左外部結合する SQL"
              code={`SELECT 顧客.顧客名, 受注.受注番号, 受注.金額
FROM 顧客
LEFT OUTER JOIN 受注
  ON 顧客.顧客番号 = 受注.顧客番号`}
            />
            <Table
              caption="左外部結合の結果（7行）"
              head={["顧客名", "受注番号", "金額"]}
              rows={[
                ["青木商店", "101", "300"],
                ["青木商店", "102", "500"],
                ["石井食品", "103", "200"],
                ["石井食品", "104", "250"],
                ["上田工業", "105", "900"],
                ["上田工業", "106", NULL],
                ["遠藤物産", NULL, NULL],
              ]}
            />
            <p>
              LEFT OUTER JOINをINNER JOINに変えると内部結合になり、最後の遠藤物産の行が消えて<strong>6行</strong>になります。上田工業の受注106は、金額がNULLでも残ります。結合の条件に使っているのは顧客番号で、金額は関係がないからです。
            </p>
            <p>
              顧客は4社なのに7行あるのは、1社に受注が2件あれば、その顧客の行が2回現れるためです。左外部結合の行数は、左の表の行数と同じになるとは限りません。
            </p>
          </Section>

          <Section id="count" title="COUNT(*)とCOUNT(列)の違い">
            <p>COUNT(*)は行の数を数えます。COUNT(列名)は、その列がNULLではない行だけを数えます。左外部結合の結果を顧客ごとにまとめて、比べてみます。</p>
            <Sql
              label="顧客ごとに件数を数える SQL"
              code={`SELECT 顧客.顧客名,
       COUNT(*),
       COUNT(受注.受注番号),
       COUNT(受注.金額)
FROM 顧客
LEFT OUTER JOIN 受注
  ON 顧客.顧客番号 = 受注.顧客番号
GROUP BY 顧客.顧客番号, 顧客.顧客名`}
            />
            <Table
              caption="数え方による件数の違い"
              head={["顧客名", "(*)", "(受注番号)", "(金額)"]}
              rows={[
                ["青木商店", "2", "2", "2"],
                ["石井食品", "2", "2", "2"],
                ["上田工業", "2", "2", "1"],
                ["遠藤物産", "1", "0", "0"],
              ]}
            />
            <p>
              遠藤物産は受注がないのに、COUNT(*)では1件になります。左外部結合が作った「受注の列がNULLの行」も、1行として数えるためです。受注の件数を知りたいときは、受注表の主キー（行を1つに決める列）である受注番号を数えます。
            </p>
          </Section>

          <Section id="having" title="WHEREとHAVINGの違い">
            <p>
              WHEREはグループにまとめる前の<strong>行</strong>を選び、HAVINGはまとめた後の<strong>グループ</strong>を選びます。SQLは、書く順番とは違い、次の順に処理すると考えると結果を追えます。
            </p>
            <Formula>
              <p>FROM・ON → WHERE → GROUP BY → HAVING → SELECT → ORDER BY</p>
            </Formula>
            <p>受注表だけを使い、同じ「400以上」という条件を、それぞれの場所に書いてみます。</p>
            <Sql
              label="WHERE で行を選んでから合計する SQL"
              code={`SELECT 顧客番号, SUM(金額)
FROM 受注
WHERE 金額 >= 400
GROUP BY 顧客番号`}
            />
            <Sql
              label="合計してから HAVING でグループを選ぶ SQL"
              code={`SELECT 顧客番号, SUM(金額)
FROM 受注
GROUP BY 顧客番号
HAVING SUM(金額) >= 400`}
            />
            <Table
              caption="合計金額の違い（単位：千円）"
              head={["顧客番号", "WHERE", "HAVING"]}
              rows={[
                ["C1", "500", "800"],
                ["C2", "行なし", "450"],
                ["C3", "900", "900"],
              ]}
            />
            <p>
              WHEREでは、400未満の受注101・103・104が合計の前に外れます。金額がNULLの受注106も、400以上とは判断できないので外れます。C2は受注が1行も残らず、結果に出ません。HAVINGでは、C2の200と250を足した450が条件を満たします。
            </p>
            <p>集計する前の行には合計がまだないので、WHEREの中にSUM(金額)を直接書くことはできません。</p>
          </Section>

          <Section id="example" title="結合と集計を合わせた例題">
            <Example
              title="例題"
              question={
                <>
                  <p>受注が2件未満の顧客に、営業の電話をかけることにしました。次のSQLの結果はどうなるでしょうか。また、COUNTの中を2か所とも「*」に変えると、結果はどう変わるでしょうか。</p>
                  <Sql
                    label="受注が2件未満の顧客を探す SQL"
                    code={`SELECT 顧客.顧客名,
       COUNT(受注.受注番号) AS 件数
FROM 顧客
LEFT OUTER JOIN 受注
  ON 顧客.顧客番号 = 受注.顧客番号
GROUP BY 顧客.顧客番号, 顧客.顧客名
HAVING COUNT(受注.受注番号) < 2`}
                  />
                </>
              }
            >
              <p>
                結果は<strong>「遠藤物産、0」の1行</strong>です。
              </p>
              <ol className="list-decimal space-y-2 pl-6">
                <li>左外部結合で7行ができ、遠藤物産の受注番号はNULLになります。</li>
                <li>顧客ごとにまとめると4グループになり、受注番号の件数は、青木商店2、石井食品2、上田工業2、遠藤物産0です。</li>
                <li>HAVINGで2未満のグループだけが残ります。</li>
              </ol>
              <p>COUNT(*)に変えても、出てくるのは遠藤物産だけですが、件数が1と表示されます。受注がない顧客を「1件ある」と読んでしまう結果です。</p>
              <p>なお、元のSQLを内部結合に変えると、遠藤物産は結合の時点で消えるので、結果は0行になります。</p>
            </Example>
          </Section>

          <Section id="mistake" title="左外部結合でまちがえやすい点">
            <p>左外部結合では、右の表に対する条件をONに書くか、WHEREに書くかで結果が変わります。「金額が400以上」という条件を加えて比べます。</p>
            <Table
              caption="条件を書く場所と、結果に残る行"
              head={["顧客名", "ONに追加", "WHEREに追加"]}
              rows={[
                ["青木商店", "500", "500"],
                ["石井食品", NULL, "行なし"],
                ["上田工業", "900", "900"],
                ["遠藤物産", NULL, "行なし"],
              ]}
            />
            <p>
              ONの条件は「つなぐ相手を探す条件」なので、相手がいなくても左の表の行は残ります。WHEREは結合が終わった後の行を選ぶため、金額がNULLの行は外れます。左外部結合と書いてあっても、WHEREで右の表の列を比べていたら、左の行が消えないかを確かめてください。
            </p>
            <p>
              受注のない顧客だけを取り出すときは、WHERE 受注.受注番号 IS NULLと書きます。NULLは「=」では比べられないので、「= NULL」と書いても行は選ばれません。
            </p>
            <p>問題を解くときは、次の3つを順に見ると、選択肢を絞りやすくなります。</p>
            <ol className="list-decimal space-y-2 pl-6">
              <li>相手のいない行があるか。あれば、結合の種類によって残るかどうかが決まります。</li>
              <li>条件は、1行ごとの値に対するものか、合計や件数に対するものか。前者はWHERE、後者はHAVINGです。</li>
              <li>COUNTの中は「*」か列名か。列名なら、その列にNULLがないかを見ます。</li>
            </ol>
            <p>
              <Link href="/sme/joho" className={LINK}>
                経営情報システムの分野と練習問題
              </Link>
              で、ほかの論点も確かめられます。計算の論点では、
              <Link href="/sme/articles/kadouritsu" className={LINK}>
                稼働率の計算
              </Link>
              も例題で説明しています。
            </p>
          </Section>
        </>
      ),
    },
  },
  {
    slug: "kadouritsu",
    title: "稼働率の計算。MTBFと直列・並列の例題",
    heading: "稼働率の計算方法。MTBF・MTTRと直列・並列を例題で解く",
    description:
      "稼働率をMTBFとMTTRから求める式と、直列・並列の計算を例題で説明します。二重化する場所で稼働率がどう変わるか、3台中2台が動けばよい構成、RASISの似た言葉の見分け方も扱います。",
    kind: "経営情報システムの論点",
    subject: "joho",
    date: "2026-12-28",
    body: {
      toc: [
        ["formula", "MTBFとMTTRから稼働率を求める"],
        ["connect", "直列と並列の稼働率"],
        ["mixed", "組み合わせた構成の例題"],
        ["two-of-three", "3台のうち2台が動けばよい構成"],
        ["rasis", "RASISの似た言葉の見分け方"],
        ["mistake", "まちがえやすい点と確かめ方"],
        ["faq", "よくある質問"],
      ],
      faq: [
        {
          q: "MTBFが長ければ、稼働率も必ず高くなりますか。",
          a: "MTTRが同じなら高くなります。MTTRが違うときは、MTBFだけでは決まりません。MTBFが190時間でMTTRが10時間の装置は95%ですが、MTBFが96時間でもMTTRが4時間なら96%です。",
        },
        {
          q: "稼働率99%は、1年にどれくらい止まる計算ですか。",
          a: "24時間365日動かす場合、1年は8,760時間なので、その1%の約88時間です。99.9%なら約8.8時間になります。",
        },
        {
          q: "同じ装置を何台並べれば、稼働率99.9%になりますか。",
          a: "1台の稼働率が90%で、1台でも動けばよい構成なら、3台です。3台とも止まる確率が0.1×0.1×0.1＝0.001となり、1から引くと0.999になります。",
        },
      ],
      content: (
        <>
          <p>
            稼働率は、使いたい時間のうち、実際に使えた時間の割合です。装置1台ならMTBF÷(MTBF＋MTTR)で求めます。複数の装置は、全部が必要なら稼働率を掛け、どれか1台でよければ「全部止まる確率」を1から引きます。
          </p>

          <Section id="formula" title="MTBFとMTTRから稼働率を求める">
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>MTBF</strong>（平均故障間隔）：修理が終わってから次に故障するまで、平均で何時間動いたか。長いほど故障しにくい装置です。
              </li>
              <li>
                <strong>MTTR</strong>（平均修理時間）：1回の故障を直すのに、平均で何時間かかったか。短いほど早く復旧できます。
              </li>
            </ul>
            <Formula>
              <p>MTBF ＝ 動いていた時間の合計 ÷ 故障の回数</p>
              <p>MTTR ＝ 修理時間の合計 ÷ 故障の回数</p>
              <p>稼働率 ＝ MTBF ÷ (MTBF ＋ MTTR)</p>
            </Formula>
            <Example
              title="例題1：運用の記録から求める"
              question={<p>あるサーバーを400時間運用したところ、その間に4回故障し、修理に合計16時間かかりました。MTBF、MTTR、稼働率を求めてください。</p>}
            >
              <p>400時間には修理の時間も含まれます。先に、動いていた時間を求めます。</p>
              <ul className="list-disc space-y-2 pl-6">
                <li>動いていた時間：400 − 16 ＝ 384時間</li>
                <li>MTBF：384 ÷ 4 ＝ 96時間</li>
                <li>MTTR：16 ÷ 4 ＝ 4時間</li>
                <li>
                  稼働率：96 ÷ (96 ＋ 4) ＝ <strong>0.96</strong>
                </li>
              </ul>
              <p>384 ÷ 400でも同じ0.96になるので、検算に使えます。MTBFを400 ÷ 4 ＝ 100時間とするのは、修理時間を引き忘れた計算です。</p>
            </Example>
            <p>
              稼働率を上げる方法は、故障を減らすことだけではありません。MTBFが190時間、MTTRが10時間なら稼働率は0.95です。MTTRを半分の5時間にすると、190 ÷ 195で約0.974になります。MTBFを2倍の380時間にしても、380 ÷ 390で同じ値です。
            </p>
          </Section>

          <Section id="connect" title="直列と並列の稼働率">
            <p>直列は、すべての装置が動いていないと全体が使えないつなぎ方です。並列は、どれか1台が動いていれば全体が使えるつなぎ方です。装置の稼働率をA、Bとし、それぞれの故障は互いに影響しないものとします。</p>
            <Formula>
              <p>直列 ＝ A × B</p>
              <p>並列 ＝ 1 − (1 − A) × (1 − B)</p>
            </Formula>
            <p>並列の式にある(1 − A)は、Aが止まっている確率です。両方とも止まる確率を求めて1から引くと、少なくとも1台が動いている確率が残ります。</p>
            <Table
              caption="稼働率0.9と0.95の装置をつないだ場合"
              head={["つなぎ方", "計算", "稼働率"]}
              rows={[
                ["直列", "0.9 × 0.95", "0.855"],
                ["並列", "1 − 0.1 × 0.05", "0.995"],
              ]}
            />
            <p>直列の答えは、いちばん低い装置の稼働率より低くなります。並列の答えは、いちばん高い装置の稼働率より高くなります。答えがこの関係に合わなければ、式を取り違えています。</p>
          </Section>

          <Section id="mixed" title="組み合わせた構成の例題">
            <p>直列と並列が混ざった構成は、内側のまとまりから順に、1台の装置に置き換えて計算します。</p>
            <ConfigFigure />
            <Example
              title="例題2：二重化する場所を比べる"
              question={
                <p>
                  AP（アプリケーションサーバー）の稼働率は0.9、DB（データベースサーバー）の稼働率は0.95です。図の構成1と構成2の稼働率を求めてください。並列の部分は、どちらか一方が動けばよいものとします。
                </p>
              }
            >
              <p>
                <strong>構成1</strong>は、先にAPの並列を計算し、その結果にDBを掛けます。
              </p>
              <ul className="list-disc space-y-2 pl-6">
                <li>APの並列：1 − 0.1 × 0.1 ＝ 0.99</li>
                <li>
                  全体：0.99 × 0.95 ＝ <strong>0.9405</strong>
                </li>
              </ul>
              <p>
                <strong>構成2</strong>は、先に1組の直列を計算し、その2組を並列にします。
              </p>
              <ul className="list-disc space-y-2 pl-6">
                <li>1組の直列：0.9 × 0.95 ＝ 0.855</li>
                <li>
                  全体：1 − 0.145 × 0.145 ＝ 0.978975、約<strong>0.979</strong>
                </li>
              </ul>
              <p>構成1は、APを何台に増やしても、全体の稼働率がDBの0.95を超えません。1台しかない装置が止まると全体も止まるからです。このような場所を単一障害点と呼びます。</p>
            </Example>
          </Section>

          <Section id="two-of-three" title="3台のうち2台が動けばよい構成">
            <p>「3台のうち2台以上が動いていればよい」という条件では、並列の式をそのまま使えません。使える場合を分けて、確率を足します。1台の稼働率がどれも0.9のときは、次のとおりです。</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>3台とも動く：0.9 × 0.9 × 0.9 ＝ 0.729</li>
              <li>ちょうど2台が動く：0.9 × 0.9 × 0.1 × 3 ＝ 0.243</li>
              <li>
                合計：0.729 ＋ 0.243 ＝ <strong>0.972</strong>
              </li>
            </ul>
            <p>2つ目の式で3を掛けるのは、止まる1台の選び方が3通りあるためです。1台でも動けばよい場合は1 − 0.1 × 0.1 × 0.1 ＝ 0.999なので、必要な台数が増えると稼働率は下がります。</p>
          </Section>

          <Section id="rasis" title="RASISの似た言葉の見分け方">
            <p>RASISは、システムを評価する5つの観点の頭文字です。訳語が似ているので、何を問う言葉かで分けます。</p>
            <Table
              caption="RASISの5つの観点"
              head={["観点", "問うこと", "関係する指標"]}
              rows={[
                ["信頼性 Reliability", "故障しにくいか", "MTBF"],
                ["可用性 Availability", "使いたいときに使えるか", "稼働率"],
                ["保守性 Serviceability", "早く直せるか", "MTTR"],
                ["保全性 Integrity", "データが正しく保たれるか", "―"],
                ["安全性 Security", "不正な利用や漏えいを防げるか", "―"],
              ]}
            />
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>信頼性と可用性</strong>：めったに故障しなくても、直すのに何日もかかれば可用性は下がります。可用性には、故障のしにくさと復旧の早さの両方が関係します。
              </li>
              <li>
                <strong>保守性と保全性</strong>：保守性は装置の直しやすさ、保全性はデータに矛盾や欠けがないことです。保全性は「完全性」、安全性は「機密性」と訳されることもあるので、英語と合わせて覚えると迷いにくくなります。
              </li>
            </ul>
          </Section>

          <Section id="mistake" title="まちがえやすい点と確かめ方">
            <ul className="list-disc space-y-2 pl-6">
              <li>並列の計算で、止まる確率を掛けたところで終えてしまう。求めたいのは動く確率なので、最後に1から引きます。</li>
              <li>図の形だけで並列と決めてしまう。装置が2台並んでいても、「両方が必要」と書かれていれば直列の計算です。</li>
              <li>途中で四捨五入する。選択肢の差が小さいことがあるので、丸めるのは最後にします。</li>
            </ul>
            <p>
              式を選ぶ前に「何台が動いていれば使えるのか」を問題文から書き出すと、直列・並列・場合分けのどれを使うかが決まります。
              <Link href="/sme/joho" className={LINK}>
                経営情報システムの分野と練習問題
              </Link>
              でも試してみてください。同じ科目の
              <Link href="/sme/articles/sql-join" className={LINK}>
                SQLの結合と集計
              </Link>
              も、手を動かすと理解しやすい論点です。
            </p>
          </Section>
        </>
      ),
    },
  },
];
