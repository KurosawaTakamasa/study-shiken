/*
  ================================================================
  /articles/kiso-word-memorize：生物基礎の用語の覚え方（このサイトの用語のページ /words の使い方）
  ================================================================
  ■ 事実をどこで確かめたか
    - 「知識の問題の配点の割合・最近の増え方」… 授業資料の過去問分析.md の集計（公式の情報ではなく傾向）
    - 「用語は当てはまらない例と一緒に覚える」「令和8年度に正答率が最も低かった小問」… 授業資料の 大学入試の傾向_生物基礎.md
    - まちがえやすい用語の組の中身 … 授業資料のスライド（どのスライドかは表の近くのコメントに書く）
    - /words のしくみ（カード・4択の2つの向き・間のあけ方・1回の数・記録は端末の中だけ）
      … packages/bio-core/src/spaced.ts と word-quiz.ts の決まり。間の日数と1回の数は、そこから読んで表示する（決まりを変えたら記事も変わる）
  記憶の研究などの外の主張は書かない。間をあけるのは「このサイトの決まり」として説明する。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { ArticleCta, ArticlePage, ArticleSection, ArticleTable, Bullets } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { INTERVAL_DAYS, SESSION_SIZE } from "@study-shiken/bio-core/spaced";

const SLUG = "kiso-word-memorize";
/* 題名・説明は src/lib/articles.ts の ARTICLES から読む（一覧・sitemap と食い違わないように） */
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/*
  覚えた用語の「次に出すまでの日数」の並び（例：「1日 → 3日 → 7日 → 14日 → 30日」）。
  INTERVAL_DAYS の先頭（箱 0）は「すぐ出す」の 0 日なので、1つめを除いて並べる。
*/
const INTERVAL_TEXT = INTERVAL_DAYS.slice(1)
  .map((d) => `${d}日`)
  .join(" → ");

/**
 * 用語のページへのリンク。
 *
 * @param props.slug 用語の slug（packages/bio-core/data/terms/ にあるもの）
 * @param props.children リンクの文字（用語の名前）
 * @returns /words/<slug> へのリンク
 */
function W({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <Link href={`/words/${slug}`} className={LINK}>
      {children}
    </Link>
  );
}

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked="2026年11月29日"
      sources={[
        { label: "授業資料「生物基礎」共通テスト対策/過去問分析.md（「要点」「問う力と資料形式」）" },
        { label: "授業資料「生物基礎」参考資料/大学入試の傾向_生物基礎.md（「要点」の6、「説明で強調する考え方」の4）" },
        { label: "授業資料「生物基礎」1-2_細胞のつくり_原核細胞と真核細胞.pptx（スライド8）" },
        { label: "授業資料「生物基礎」1-4_代謝とATP.pptx（スライド4〜5）" },
        { label: "授業資料「生物基礎」3-3_神経系と自律神経.pptx（スライド8・10）" },
        { label: "授業資料「生物基礎」3-5_血糖濃度の調節と糖尿病.pptx（スライド6〜7・9・14）" },
        { label: "授業資料「生物基礎」5-1_植生と光の環境.pptx（スライド11）" },
        { label: "授業資料「生物基礎」5-2_遷移の流れ.pptx（スライド8）" },
      ]}
      toc={[
        { id: "why", title: "なぜ用語から始めるのか" },
        { id: "own-words", title: "意味を自分のことばで言えるようにする" },
        { id: "pairs", title: "まちがえやすい用語は、並べて比べる" },
        { id: "site", title: "このサイトの用語のページの使い方" },
      ]}
    >
      <p>
        生物基礎では、たくさんの用語が出てきます。用語は、知識の問題で直接問われるだけでなく、グラフや実験の問題を読むときの土台にもなります。
        この記事では、用語を覚えるときに大切な2つのこと（意味を自分のことばで言えること、まちがえやすい用語と比べること）と、
        このサイトの
        <Link href="/words" className={LINK}>
          用語のページ
        </Link>
        の使い方を説明します。
      </p>

      <ArticleSection id="why" title="なぜ用語から始めるのか">
        <p>
          授業資料の過去問分析では、令和3〜8年度の12回の配点のうち、知識を問う問題が38%でいちばん多く、最近の本試験では知識の問題の配点が増えていました
          （令和4年度の9点から、令和8年度の27点へ）。これは公式の決まりではなく、これまでの傾向です。
        </p>
        <p>
          ただし、用語の名前だけを覚えても十分ではありません。授業資料の分析では、令和8年度の本試験で正答率がいちばん低かった小問は、すべての生物に共通する点を問う知識の問題でした。
          「その用語が、どこまで当てはまるか」まで説明できる力が求められています。
        </p>
      </ArticleSection>

      <ArticleSection id="own-words" title="意味を自分のことばで言えるようにする">
        <p>用語を覚えたかどうかは、次の3つで確かめられます。</p>
        <Bullets
          items={[
            "用語を見て、意味を自分のことばで言える",
            "意味を聞いて、用語の名前が出てくる",
            "その用語が当てはまらない例を1つ言える",
          ]}
        />
        <p>
          3つめがとくに大切です。たとえば<W slug="anabolism">同化</W>なら、「光合成は同化の代表だが、同化をするのは植物だけではない。動物もアミノ酸からタンパク質をつくる」
          のように、当てはまる範囲まで言えると、「すべて」「だけ」を使った選択肢にだまされにくくなります。
          第1章のこうした点は「
          <Link href="/articles/kiso-ch1-points" className={LINK}>
            第1章の要点
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      {/* 1-4 スライド4〜5、1-2 スライド8、3-3 スライド8・10、3-5 スライド6〜7・9・14、5-1 スライド11、5-2 スライド8 */}
      <ArticleSection id="pairs" title="まちがえやすい用語は、並べて比べる">
        <p>
          名前や役割が似ている用語は、1つずつ覚えるより、2つを並べて「どこがちがうか」で覚えるほうが混ざりにくくなります。授業で取り上げている組の例です。
        </p>
        <ArticleTable
          caption="まちがえやすい用語の組（授業資料の例）"
          head={["組", "ちがい"]}
          rows={[
            [
              <>
                <W slug="anabolism">同化</W>／<W slug="catabolism">異化</W>
              </>,
              "同化は簡単な物質から複雑な物質をつくり、エネルギーを吸収する。異化は複雑な物質を分解し、エネルギーを放出する",
            ],
            [
              <>
                <W slug="prokaryotic-cell">原核細胞</W>／<W slug="eukaryotic-cell">真核細胞</W>
              </>,
              "原核細胞には核やミトコンドリアがない。真核細胞にはある。DNA と細胞膜はどちらにもある",
            ],
            [
              <>
                <W slug="sympathetic-nerve">交感神経</W>／<W slug="parasympathetic-nerve">副交感神経</W>
              </>,
              "交感神経は活動のとき（心臓の拍動を促進・瞳孔を拡大）、副交感神経は休息のとき（拍動を抑制・瞳孔を縮小）にはたらき、逆向きにはたらく",
            ],
            [
              <>
                <W slug="insulin">インスリン</W>／<W slug="glucagon">グルカゴン</W>
              </>,
              "インスリンは血糖濃度を下げる（血糖を下げるホルモンは主にインスリンだけ）。グルカゴンは血糖濃度を上げる",
            ],
            [
              <>
                <W slug="sun-tree">陽樹</W>／<W slug="shade-tree">陰樹</W>
              </>,
              "陽樹は強い光でよく育つ木で、暗い林床では幼木が育ちにくい。陰樹は、幼木が弱い光でも育つ木",
            ],
          ]}
        />
        <p>
          比べるときは、「同化はエネルギーを吸収、異化は放出」のように、同じ物差しで1行ずつ並べるのがこつです。
          各章の用語は、
          <Link href="/words/chapter/1" className={LINK}>
            第1章
          </Link>
          から
          <Link href="/words/chapter/6" className={LINK}>
            第6章
          </Link>
          まで、章ごとに見られます。
        </p>
      </ArticleSection>

      <ArticleSection id="site" title="このサイトの用語のページの使い方">
        <p>
          このサイトの<Link href="/words" className={LINK}>用語のページ</Link>では、カードと4択クイズで用語を覚えられます。登録は要りません。
        </p>
        <ArticleTable
          caption="用語のページでできること"
          head={["使い方", "内容"]}
          rows={[
            ["カード", "用語を見て意味を思い出し、「覚えた」か「まだ」かを自分で選ぶ"],
            ["4択クイズ（意味 → 用語）", "意味の文を読んで、用語を4つから選ぶ"],
            ["4択クイズ（用語 → 意味）", "用語を見て、意味を4つから選ぶ"],
          ]}
        />
        <p>
          4択クイズのまちがいの選択肢には、なるべく、その用語とまちがえやすい用語（同化に対する異化など）や、同じレクチャーの用語が出ます。
          似た用語と見分けられるかどうかを確かめるためです。
        </p>
        <p>このサイトでは、次の決まりで、用語を出す順番を決めています。</p>
        <Bullets
          items={[
            "「まだ」の用語やクイズでまちがえた用語は、同じ回のうちに、少しあとでもう一度出す",
            `覚えた用語は、${INTERVAL_TEXT}と、だんだん間をあけてまた出す`,
            "覚えていなかったら、いちばん短い間からやり直す",
            `1回に出す用語は${SESSION_SIZE}個（スマホでも続けやすい数）`,
          ]}
        />
        <p>
          どの用語をいつ覚えたかの記録は、使っている端末（ブラウザ）の中にだけ保存し、サーバーには送りません。そのため、別の端末やブラウザでは記録が引き継がれません。
        </p>
        <p>
          用語を覚えたら、問題の中で使えるかを確かめましょう。勉強の全体の順番は「
          <Link href="/articles/kiso-study-plan" className={LINK}>
            勉強の進め方
          </Link>
          」で提案しています。
        </p>
        <ArticleCta title="章ごとに問題で確かめる" href="/practice" label="章別の練習を見る">
          覚えた用語が問題の中で使えるかを、章ごとの練習で確かめられます。時間の制限はありません。
        </ArticleCta>
      </ArticleSection>
    </ArticlePage>
  );
}
