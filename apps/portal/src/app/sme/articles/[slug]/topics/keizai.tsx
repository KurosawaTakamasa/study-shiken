/*
  経済学・経済政策の論点の記事（IS-LM分析、需要の価格弾力性）。
  題名・説明・本文・よくある質問をここに書き、sme-articles.ts と bodies.tsx が読みこむ。
  例題の数字はこの記事のために作ったもの。過去問や練習問題の文は写さない（解く前に答えが見えてしまうため）。
*/
import Link from "next/link";
import { LINK, Section, Table } from "../parts";
import type { TopicArticle } from "./types";

/** 経済学・経済政策の科目のページへのリンク */
const Keizai = () => (
  <Link href="/sme/keizai" className={LINK}>
    経済学・経済政策
  </Link>
);

/** 計算式を、本文と見分けやすい枠に入れて出す */
const Formula = ({ children }: { children: string }) => <p className="rounded-xl border border-line bg-bg p-4 font-bold">{children}</p>;

/**
 * 政府支出を増やしたときの IS-LM の図。
 * 本文の例題の式（IS：Y＝800−50r、LM：Y＝500＋50r、支出を増やした後の IS：Y＝900−50r）から点を計算している。
 * 色だけに頼らず、線の種類（実線・破線）と文字でも見分けられるようにした。
 */
const IsLmChart = () => (
  <figure>
    <svg
      viewBox="0 0 480 300"
      role="img"
      aria-label="横軸が国民所得、縦軸が利子率のグラフ。右下がりのIS曲線と右上がりのLM曲線が、所得650、利子率3%で交わる。IS曲線が右に移ると、交点は所得700、利子率4%に動く"
      className="mx-auto w-full max-w-lg text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M60 15 V250 H465" strokeWidth="1.5" />
      <path d="M60 22 L435 250" />
      <path d="M60 250 L435 22" />
      <path d="M185 22 L435 174" strokeDasharray="8 5" className="text-brand-accent-ink" />
      <path d="M60 136 H372.5 M247.5 136 V250 M60 98 H310 V250 M372.5 136 V250" strokeWidth="1" strokeDasharray="2 4" />
      <g fill="currentColor" stroke="none" fontSize="14">
        <circle cx="247.5" cy="136" r="5" />
        <circle cx="310" cy="98" r="5" className="text-brand-accent-ink" />
        <text x="8" y="12">
          利子率（%）
        </text>
        <text x="50" y="141" textAnchor="end">
          3
        </text>
        <text x="50" y="103" textAnchor="end">
          4
        </text>
        <text x="247.5" y="268" textAnchor="middle">
          650
        </text>
        <text x="310" y="268" textAnchor="middle">
          700
        </text>
        <text x="372.5" y="268" textAnchor="middle">
          750
        </text>
        <text x="465" y="290" textAnchor="end">
          国民所得（兆円）
        </text>
        <text x="440" y="26">
          LM
        </text>
        <text x="440" y="244">
          IS
        </text>
        <text x="440" y="178">
          IS′
        </text>
      </g>
    </svg>
    <figcaption className="mt-2 text-sm text-sub">例題の式で描いた図。政府支出を増やすと、IS曲線が破線のIS′に移ります。</figcaption>
  </figure>
);

/**
 * 直線の需要曲線の上で弾力性が変わることを示す図。
 * 本文の式 Q＝200−2P から点を計算している（真ん中の点が、価格50円・数量100個）。
 */
const DemandChart = () => (
  <figure>
    <svg
      viewBox="0 0 480 300"
      role="img"
      aria-label="横軸が数量、縦軸が価格のグラフ。価格100円から数量200個まで右下がりの直線の需要曲線があり、真ん中の価格50円、数量100個で弾力性が1、それより左上は1より大きく、右下は1より小さい"
      className="mx-auto w-full max-w-lg text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M60 15 V250 H465" strokeWidth="1.5" />
      <path d="M60 30 L440 250" />
      <path d="M60 140 H250 V250" strokeWidth="1" strokeDasharray="2 4" />
      <g fill="currentColor" stroke="none" fontSize="14">
        <circle cx="250" cy="140" r="5" className="text-brand-accent-ink" />
        <text x="8" y="12">
          価格（円）
        </text>
        <text x="50" y="36" textAnchor="end">
          100
        </text>
        <text x="50" y="145" textAnchor="end">
          50
        </text>
        <text x="250" y="268" textAnchor="middle">
          100
        </text>
        <text x="440" y="268" textAnchor="middle">
          200
        </text>
        <text x="465" y="290" textAnchor="end">
          数量（個）
        </text>
        <text x="165" y="75">
          弾力性は1より大きい
        </text>
        <text x="265" y="138">
          弾力性はちょうど1
        </text>
        <text x="340" y="180">
          1より小さい
        </text>
      </g>
    </svg>
    <figcaption className="mt-2 text-sm text-sub">Q＝200−2Pの需要曲線。傾きは同じでも、弾力性は場所によって違います。</figcaption>
  </figure>
);

export const KEIZAI: readonly TopicArticle[] = [
  {
    slug: "is-lm",
    title: "IS-LM分析とは？財政・金融政策を例題で",
    heading: "IS-LM分析とは？ 財政政策・金融政策の効果を例題で理解する",
    description:
      "IS-LM分析を、IS曲線とLM曲線の意味から説明します。財政政策と金融政策で動く曲線、クラウディングアウト、流動性のわなを整理し、連立方程式で均衡の所得と利子率を求める例題を解きます。",
    kind: "経済学の論点",
    subject: "keizai",
    date: "2026-12-28",
    body: {
      toc: [
        ["curves", "IS曲線とLM曲線の意味"],
        ["policy", "財政政策と金融政策で動く曲線"],
        ["example", "例題：均衡の所得と利子率を求める"],
        ["crowding", "クラウディングアウト"],
        ["trap", "流動性のわなと極端なケース"],
        ["mistake", "まちがえやすい点"],
        ["faq", "よくある質問"],
      ],
      content: (
        <>
          <p>
            IS-LM分析は、国民所得と利子率が同時にどう決まるかを、2本の曲線の交点で考える方法です。財政政策はIS曲線を、金融政策はLM曲線を動かします。どちらの曲線が、どちらに動くかを決めてから交点を見ると、所得と利子率の変化が分かります。
          </p>
          <p>
            このサイトの集計では、2007〜2026年度（2023年度の再試験を含む）の525問のうち、「IS-LM分析と財政・金融政策」の分野は41問でした。
          </p>
          <Section id="curves" title="IS曲線とLM曲線の意味">
            <p>
              <strong>IS曲線</strong>は、財市場（モノやサービスの市場）で需要と供給が等しくなる、国民所得と利子率の組み合わせです。利子率が下がると、お金を借りやすくなって投資が増え、所得も増えます。そのため、ふつうは右下がりになります。
            </p>
            <p>
              <strong>LM曲線</strong>は、貨幣市場で貨幣の需要と供給が等しくなる組み合わせです。所得が増えると、買い物などに使う貨幣の需要が増えます。貨幣の供給量が同じなら、利子率が上がって貨幣を持とうとする量を抑えないと、つり合いません。そのため、ふつうは右上がりになります。
            </p>
            <p>2本の交点では、財市場と貨幣市場が同時につり合います。なお、この分析では物価は変わらないと考えます。</p>
          </Section>
          <Section id="policy" title="財政政策と金融政策で動く曲線">
            <Table
              caption="景気を刺激する政策の効果（ふつうの形の曲線の場合）"
              head={["政策", "動く曲線", "所得", "利子率"]}
              rows={[
                ["政府支出の増加・減税", "ISが右へ", "増える", "上がる"],
                ["貨幣供給量の増加", "LMが右へ", "増える", "下がる"],
              ]}
            />
            <p>
              所得が増える点は同じで、利子率の動きが逆です。引き締めの政策なら、曲線は左へ動き、結果もすべて逆になります。財政政策と金融緩和を同時に行うと、所得は増えますが、利子率がどう動くかは2つの政策の大きさによります。
            </p>
          </Section>
          <Section id="example" title="例題：均衡の所得と利子率を求める">
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-sm font-bold text-brand-accent-ink">例題</p>
              <p className="mt-1">ある経済が次の式で表されるとします。Yは国民所得、Cは消費、Iは投資、rは利子率（%）で、金額の単位は兆円です。</p>
              <ul className="mt-2 list-disc pl-6">
                <li>消費：C＝40＋0.8（Y−100） ※100は租税</li>
                <li>投資：I＝100−10r</li>
                <li>政府支出：100</li>
                <li>貨幣需要：0.2Y−10r＋50</li>
                <li>貨幣供給：150</li>
              </ul>
              <p className="mt-2">（1）均衡の国民所得と利子率を求めてください。（2）政府支出を120に増やすと、どう変わるでしょうか。</p>
            </div>
            <details className="group rounded-xl border border-line p-4 open:bg-bg">
              <summary className="cursor-pointer font-bold text-navy">答えと考え方を読む</summary>
              <p className="mt-3">
                <strong>IS曲線</strong>は、Y＝C＋I＋政府支出に式を入れて求めます。Y＝40＋0.8（Y−100）＋100−10r＋100を整理すると、0.2Y＝160−10r、つまりY＝800−50rです。
              </p>
              <p className="mt-3">
                <strong>LM曲線</strong>は、貨幣需要＝貨幣供給と置きます。0.2Y−10r＋50＝150なので、Y＝500＋50rです。
              </p>
              <p className="mt-3">
                （1）800−50r＝500＋50rを解くと、<strong>r＝3%、Y＝650兆円</strong>です。検算すると、消費480＋投資70＋政府支出100＝650で、合っています。
              </p>
              <p className="mt-3">
                （2）IS曲線だけがY＝900−50rに変わります。900−50r＝500＋50rより、<strong>r＝4%、Y＝700兆円</strong>です。所得は50兆円増え、利子率は1ポイント上がります。
              </p>
            </details>
            <p>
              同じ経済で、政府支出は100のまま、貨幣供給を150から170に増やすと、LM曲線はY＝600＋50rになります。均衡はr＝2%、Y＝700兆円です。所得の増え方は（2）と同じですが、利子率は下がります。
            </p>
          </Section>
          <Section id="crowding" title="クラウディングアウト">
            <p>
              <strong>クラウディングアウト</strong>は、政府支出の増加で利子率が上がり、民間の投資が減ることです。例題の数字で大きさを確かめます。
            </p>
            <IsLmChart />
            <p>
              利子率が3%のままなら、所得は750兆円まで増えるはずでした。限界消費性向（所得が1増えたときの消費の増加分）が0.8なので、乗数は1÷（1−0.8）＝5となり、政府支出20×5＝100兆円増える計算です。
            </p>
            <p>
              実際には利子率が4%に上がり、投資は70から60に減ります。投資の減少10×5＝50兆円の分だけ打ち消され、所得の増加は100−50＝50兆円にとどまります。
            </p>
          </Section>
          <Section id="trap" title="流動性のわなと極端なケース">
            <p>
              <strong>流動性のわな</strong>は、利子率が十分に低く、貨幣の供給を増やしても人々がそのまま持ち続けるため、利子率がそれ以上下がらない状態です。LM曲線は水平になります。このとき金融政策で所得は増えませんが、財政政策は利子率を上げないので、クラウディングアウトなしで乗数どおりに効きます。
            </p>
            <Table
              caption="曲線の形と政策の効き方"
              head={["状況", "曲線の形", "財政政策", "金融政策"]}
              rows={[
                ["流動性のわな", "LMが水平", "乗数どおり効く", "効かない"],
                ["投資が利子率に反応しない", "ISが垂直", "乗数どおり効く", "効かない"],
                ["貨幣需要が利子率に反応しない", "LMが垂直", "効かない", "効く"],
              ]}
            />
            <p>
              LM曲線が垂直なら、政府支出を増やしても利子率が上がるだけで、増やした分と同じだけ投資が減ります。これを完全なクラウディングアウトといいます。
            </p>
          </Section>
          <Section id="mistake" title="まちがえやすい点">
            <ul className="list-disc space-y-2 pl-6">
              <li>利子率の変化で投資が増減するのは、IS曲線の「上」の動きです。曲線そのものは動きません。動くのは、政府支出や租税など、利子率と所得以外の条件が変わったときです。</li>
              <li>IS曲線が右へ動く幅は、所得の実際の増加分とは違います。例題では、曲線は100動き、所得の増加は50です。</li>
              <li>投資が利子率に敏感に反応するほど、IS曲線の傾きはゆるやかになります。「敏感だから急」と逆に覚えないようにします。</li>
            </ul>
            <p>
              選択肢を読むときは、「どの市場の話か」「動く曲線はどちらか」「傾きは極端でないか」の順に確かめると、整理しやすくなります。
            </p>
            <p>
              練習は、
              <Keizai />
              のページから始められます。ミクロ経済学の計算は、
              <Link href="/sme/articles/kakaku-danryokusei" className={LINK}>
                需要の価格弾力性の記事
              </Link>
              で例題を解けます。
            </p>
          </Section>
        </>
      ),
      faq: [
        {
          q: "ISとLMは何の略ですか？",
          a: "ISは投資（Investment）と貯蓄（Saving）、LMは流動性選好（Liquidity preference）と貨幣供給（Money supply）の頭文字です。ISは財市場、LMは貨幣市場のつり合いを表します。",
        },
        {
          q: "減税と政府支出の増加は、同じ額なら効果も同じですか？",
          a: "同じではありません。所得にかかわらず一定額の税を減らす場合、減税分の一部は貯蓄に回るため、IS曲線が動く幅は政府支出を同じ額だけ増やすより小さくなります。限界消費性向が0.8なら、乗数は政府支出が5、減税が4です。",
        },
        {
          q: "物価が上がると、LM曲線はどう動きますか？",
          a: "貨幣供給量（名目）が同じまま物価が上がると、物価で割った実質の貨幣供給量が減るので、LM曲線は左へ動きます。",
        },
      ],
    },
  },
  {
    slug: "kakaku-danryokusei",
    title: "需要の価格弾力性の計算と総収入を例題で",
    heading: "需要の価格弾力性とは？ 計算式と総収入の関係を例題で理解する",
    description:
      "需要の価格弾力性の計算式を、数値の例題で確かめます。値上げで総収入が増える場合と減る場合の見分け方、直線の需要曲線の上で弾力性が変わる理由、傾きとの違いを図と表で説明します。",
    kind: "経済学の論点",
    subject: "keizai",
    date: "2026-12-28",
    body: {
      toc: [
        ["formula", "需要の価格弾力性の計算式"],
        ["example", "例題：弾力性を計算する"],
        ["revenue", "弾力性と総収入の関係"],
        ["line", "直線の需要曲線の上で弾力性は変わる"],
        ["factor", "弾力性が大きくなりやすい財"],
        ["mistake", "まちがえやすい点"],
        ["faq", "よくある質問"],
      ],
      content: (
        <>
          <p>
            需要の価格弾力性は、価格が1%変わったときに、需要量が何%変わるかを表す数字です。1より大きければ、値上げで総収入（価格×数量）は減り、1より小さければ増えます。値上げや値下げで売上がどう変わるかを考えるときの、手がかりになります。
          </p>
          <p>
            このサイトの集計では、弾力性を含む「市場均衡・弾力性・余剰分析」の分野は、2007〜2026年度（2023年度の再試験を含む）の525問のうち49問でした。
          </p>
          <Section id="formula" title="需要の価格弾力性の計算式">
            <Formula>需要の価格弾力性＝−（需要量の変化率÷価格の変化率）</Formula>
            <p>
              ふつうは価格が上がると需要量が減るので、割り算の答えはマイナスになります。先頭にマイナスを付けるのは、プラスの数字にして大きさを比べやすくするためです。
            </p>
            <p>
              変化率は「変化した量÷変化する前の量」です。需要曲線が式で与えられたときは、1点での弾力性を次の式で求めます。ΔQ÷ΔPは、価格が1円変わったときの需要量の変化です。
            </p>
            <Formula>1点での弾力性＝−（ΔQ÷ΔP）×（P÷Q）</Formula>
          </Section>
          <Section id="example" title="例題：弾力性を計算する">
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-sm font-bold text-brand-accent-ink">例題1</p>
              <p className="mt-1">
                ある店が菓子パンを100円から110円に値上げしたところ、1か月の販売量が500個から400個に減りました。ほかの条件は変わらないとします。値上げ前を基準にした需要の価格弾力性と、総収入の変化を求めてください。
              </p>
            </div>
            <details className="group rounded-xl border border-line p-4 open:bg-bg">
              <summary className="cursor-pointer font-bold text-navy">答えと考え方を読む</summary>
              <p className="mt-3">価格の変化率は10÷100＝10%、需要量の変化率は−100÷500＝−20%です。</p>
              <p className="mt-3">
                弾力性は−（−20%÷10%）＝<strong>2</strong>です。
              </p>
              <p className="mt-3">
                総収入は100円×500個＝50,000円から、110円×400個＝44,000円へ、<strong>6,000円減ります</strong>。弾力性が1より大きいので、単価が上がる効果より、販売量が減る効果のほうが大きくなりました。
              </p>
            </details>
          </Section>
          <Section id="revenue" title="弾力性と総収入の関係">
            <Table
              caption="弾力性の大きさと総収入の動き"
              head={["弾力性", "値上げすると", "値下げすると"]}
              rows={[
                ["1より大きい（弾力的）", "総収入は減る", "総収入は増える"],
                ["ちょうど1", "ほぼ変わらない", "ほぼ変わらない"],
                ["1より小さい（非弾力的）", "総収入は増える", "総収入は減る"],
              ]}
            />
            <p>
              総収入は価格と数量のかけ算です。価格が上がる割合より、数量が減る割合のほうが大きければ、総収入は減ります。この関係は価格を少しだけ動かしたときのもので、大きく動かす場合は、変更の前後の金額を直接計算するほうが確実です。
            </p>
            <div className="rounded-xl border border-line bg-bg p-4">
              <p className="text-sm font-bold text-brand-accent-ink">例題2</p>
              <p className="mt-1">
                価格200円で1,000個売れている日用品があります。需要の価格弾力性は0.5です。10%値上げすると、総収入はいくらになるでしょうか。
              </p>
            </div>
            <details className="group rounded-xl border border-line p-4 open:bg-bg">
              <summary className="cursor-pointer font-bold text-navy">答えと考え方を読む</summary>
              <p className="mt-3">
                需要量は10%×0.5＝5%減って950個、価格は220円です。総収入は220円×950個＝<strong>209,000円</strong>で、値上げ前の200,000円から9,000円増えます。
              </p>
            </details>
          </Section>
          <Section id="line" title="直線の需要曲線の上で弾力性は変わる">
            <p>
              需要曲線がQ＝200−2Pの直線だとします。価格が1円上がると、どこでも需要量は2個減ります。それでも弾力性は一定ではありません。計算式のP÷Qが、場所によって変わるからです。
            </p>
            <DemandChart />
            <Table
              caption="Q＝200−2Pの上の点ごとの弾力性と総収入"
              head={["価格", "数量", "弾力性", "総収入"]}
              rows={[
                ["80円", "40個", "4", "3,200円"],
                ["60円", "80個", "1.5", "4,800円"],
                ["50円", "100個", "1", "5,000円"],
                ["40円", "120個", "約0.67", "4,800円"],
                ["20円", "160個", "0.25", "3,200円"],
              ]}
            />
            <p>
              たとえば価格80円の点では、2×80÷40＝4です。価格が高く数量が少ない左上ほど弾力性は大きく、右下ほど小さくなります。真ん中の点でちょうど1になり、総収入もそこで最大です。
            </p>
          </Section>
          <Section id="factor" title="弾力性が大きくなりやすい財">
            <ul className="list-disc space-y-2 pl-6">
              <li>代わりになる商品が多い財。値上がりすると、ほかの商品に乗りかえやすいためです。</li>
              <li>ぜいたく品。買うのをやめても生活に困りにくいためです。必需品は小さくなりやすいです。</li>
              <li>支出に占める割合が大きい財。値上がりが家計に響きやすいためです。</li>
            </ul>
            <p>同じ財でも、時間がたつほど代わりを探せるので、短期より長期のほうが大きくなる傾向があります。</p>
          </Section>
          <Section id="mistake" title="まちがえやすい点">
            <ul className="list-disc space-y-2 pl-6">
              <li>弾力性と傾きは別のものです。傾きは「何個・何円」の変化、弾力性は「何%」の変化を比べます。直線の需要曲線では、傾きが同じでも弾力性は変わります。</li>
              <li>割り算の上下に注意します。需要量の変化率が上（割られる数）、価格の変化率が下（割る数）です。</li>
              <li>総収入と利益は違います。総収入が最大になる価格でも、費用を引いた利益が最大とは限りません。</li>
            </ul>
            <p>
              縦軸を価格とするグラフで2本の需要曲線が同じ点で交わっているなら、その点での弾力性は、傾きのゆるやかな曲線のほうが大きくなります。PとQが共通なので、傾きの違いだけで比べられるからです。交わっていない場所どうしは、式に数字を入れて比べます。
            </p>
            <p>
              練習は、
              <Keizai />
              のページから始められます。マクロ経済学の計算は、
              <Link href="/sme/articles/is-lm" className={LINK}>
                IS-LM分析の記事
              </Link>
              で例題を解けます。
            </p>
          </Section>
        </>
      ),
      faq: [
        {
          q: "弾力性が0や無限大になるのは、どんなときですか？",
          a: "価格が変わっても需要量がまったく変わらなければ0で、需要曲線は垂直です。価格が少し上がるだけで需要がなくなる場合は無限大で、需要曲線は水平です。",
        },
        {
          q: "弾力性がどの点でも1になる需要曲線はありますか？",
          a: "あります。価格×数量がいつも同じ値になる曲線（直角双曲線）です。たとえばP×Q＝1,000なら、価格を変えても総収入は1,000のままです。",
        },
        {
          q: "値上げ前と値上げ後のどちらを基準にするかで、答えは変わりますか？",
          a: "変わります。例題1は値上げ前を基準にすると2ですが、前後の平均（価格105円、数量450個）を基準にすると約2.33です。問題文に基準の指定があれば、それに従って計算します。",
        },
      ],
    },
  },
];
