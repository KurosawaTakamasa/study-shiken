/*
  ================================================================
  /articles/pyj-study-method：Python 3 実践試験の勉強のしかた（勉強の順番・時間の配り方・コードを手で追う練習）
  ================================================================
  試験の形式（75分・40問・持ち込み禁止）は、協会の試験のページ（src/lib/sources.ts）で 2026-12-15 に確かめたもの。
  勉強の順番と時間の配り方は、このサイトの考え方として書く（公式の推奨のようには書かない）。
  記事のコードは、この記事のために書いたもの。Python 3.14.10 で動かして、出力をそのまま載せた（2026-12-15）。

  ■ 書かないこと
    - 「これで合格できる」のように合格を約束する言い方
    - 勉強時間の目安（協会は示していない）
    - 本番の CBT の画面にメモやマーカーの道具があるか（公式のページで確かめられなかった）
    - 特定の本・講座のすすめ
*/

import Link from "next/link";

import {
  ArticleCode,
  ArticleCta,
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  Ext,
  type FaqItem,
} from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/sources";

const SLUG = "pyj-study-method";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 手で追う練習の例（この記事のために書いたコード。Python 3.14 で動かして確かめた） */
const TRACE_CODE = `nums = [3, 1, 2]
pairs = [(n, n * n) for n in sorted(nums, reverse=True)]
first, *rest = pairs
print(first)
print(rest)`;

/** TRACE_CODE を Python 3.14 で動かした結果 */
const TRACE_OUTPUT = `(3, 9)
[(2, 4), (1, 1)]`;

/** 自分のパソコンで Python 3.14 を動かす例（uv を使う場合。コマンドの説明は本文） */
const RUN_CODE = `# Python 3.14 で、ファイル try.py を動かす（uv を使う場合）
uv run --python 3.14 python try.py

# 対話モード（1行ずつ打って結果を見る）を開く
uv run --python 3.14 python`;

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "勉強時間はどのくらい必要ですか？",
    answerText:
      "協会は勉強時間の目安を示していません。Python をどのくらい書いてきたかで大きく変わるので、まず分野別の練習を1回ずつ解いて、時間をかける分野を決めるとよいでしょう。",
  },
  {
    question: "本番でメモは取れますか？",
    answerText:
      "試験のページには、CBT のため筆記用具・メモ帳の持ち込みは禁止と書かれています。コードの出力を頭の中で追う練習をしておくと安心です。このサイトの模擬試験では、画面の中でマーカー・打ち消し線・メモを使えます。",
  },
  {
    question: "このサイトの模擬試験で 70% をこえれば合格できますか？",
    answerText:
      "約束はできません。合格ラインの正答率 70% は公式の値ですが、このサイトの問題はオリジナルで、本番の問題とは違います。弱い分野を見つける道具として使ってください。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.examJissen, SRC.docsTutorial, SRC.docsLibrary]}
      toc={[
        { id: "features", title: "まず知っておきたい試験の特徴" },
        { id: "steps", title: "勉強の順番の一例" },
        { id: "trace", title: "コードの出力を手で追う練習" },
        { id: "run", title: "実際に動かして確かめる" },
        { id: "time", title: "40問を75分で解く時間の配り方" },
        { id: "site", title: "このサイトの使い方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Python 3 実践試験は、コードを読んで動きを見ぬく力と、標準ライブラリの使い方の知識の両方が問われる試験です。
        この記事では、勉強の順番と、試験の時間の使い方、このサイトの使い方を説明します。勉強の順番は、このサイトの考え方です。
      </p>

      <ArticleSection id="features" title="まず知っておきたい試験の特徴">
        <Bullets
          items={[
            "75分で40問。1問あたり平均で約1分50秒です。",
            "合格ラインは正答率 70%（40問なら28問）です。",
            "章ごとの問題数が決まっていて、言語仕様の章（7問）がいちばん多く出ます。",
            "筆記用具・メモ帳の持ち込みは禁止です。コードの動きは、頭の中で追うことになります。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="steps" title="勉強の順番の一例">
        <ArticleTable
          caption="勉強の順番の一例（このサイトの考え方）"
          head={["段階", "すること"]}
          rows={[
            ["1. 範囲を知る", "章ごとの問題数と、出題されない節を確かめる。問題の多い章（言語仕様・データ型・テキスト）を先にする"],
            ["2. 今の力を知る", "分野別の練習の第1回を、15の分野で1回ずつ解く。正答率の低い分野が、時間をかける分野"],
            ["3. 分野ごとに学ぶ", "公式ドキュメントで、苦手な分野のモジュールや文法を読み、小さなコードを書いて動かす"],
            ["4. 本番の形で通して解く", "模擬試験（40問・75分）を時間をはかって解き、時間の配り方と、まだ弱い分野を確かめる"],
            ["5. 解説で仕上げる", "間違えた問題と、迷って当たった問題の解説を読み直し、コードを自分で動かして確かめる"],
          ]}
        />
        <p>
          範囲の表は
          <Link href="/articles/pyj-chapters" className={LINK}>
            出題範囲：章ごとの問題数
          </Link>
          の記事にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="trace" title="コードの出力を手で追う練習">
        <p>
          コードの出力を選ぶ問題では、コードを1行ずつ読んで、変数の中身がどう変わるかを追います。
          次のコードは、この記事のために作った例です。実行する前に、2つの print が何を出すかを考えてみてください。
        </p>
        <ArticleCode caption="手で追う練習の例" code={TRACE_CODE} output={TRACE_OUTPUT} />
        <Bullets
          items={[
            "sorted(nums, reverse=True) は、大きい順に並べた新しいリスト [3, 2, 1] を返します。",
            "内包表記で、各数とその2乗の組（タプル）のリストができます。",
            "first, *rest = pairs のアンパックで、first に最初の組、rest に残りのリストが入ります。",
          ]}
        />
        <p>
          追うときは、紙に書く代わりに「この行のあと、変数はこうなる」と頭の中で言葉にしていくと、本番でも同じやり方ができます。
          最後に実際に動かして、自分の答えと合っているかを確かめます。
        </p>
      </ArticleSection>

      <ArticleSection id="run" title="実際に動かして確かめる">
        <p>
          迷ったところは、コードを動かして確かめるのがいちばん確実です。Python の公式サイトから入れた Python でも、
          uv（Python の環境を管理する道具。1章の範囲にも入っています）でも動かせます。uv を使う場合は、次のように版を指定して動かせます。
        </p>
        <ArticleCode caption="Python 3.14 でコードを動かすコマンドの例（uv を使う場合）" code={RUN_CODE} lang="text" />
        <Bullets
          items={[
            "対話モードでは、式を打つとすぐに値が表示されるので、メソッドの戻り値を確かめるのに便利です。",
            "モジュールの関数の引数や戻り値は、公式ドキュメントの標準ライブラリのページで確かめます。",
            "実行のたびに変わる値（時刻・乱数など）は、毎回同じ結果にならないことも確かめておきます。",
          ]}
        />
        <p>
          言語の基本は
          <Ext href={SRC.docsTutorial.url}>Python チュートリアル（公式ドキュメント）</Ext>
          、モジュールは
          <Ext href={SRC.docsLibrary.url}>Python 標準ライブラリ（公式ドキュメント）</Ext>
          で調べられます。
        </p>
      </ArticleSection>

      <ArticleSection id="time" title="40問を75分で解く時間の配り方">
        <p>75分 ÷ 40問 ＝ 1問あたり約1分50秒です。次のような時間の配り方が目安になります（このサイトの考え方）。</p>
        <Bullets
          items={[
            "知識を問う短い問題は、知っていればすぐに答えて、コードを読む問題に時間を回す",
            "長いコードの問題で2分をこえたら、いったん答えを選んで先に進み、あとで見直す",
            "25分で15問ほど、50分で30問ほどを目安に、途中で進み具合を確かめる",
            "最後の10分ほどを、見直しのために残す",
          ]}
        />
        <p>本番の画面の使い方（問題の見直しのしかたなど）は、申込先の案内で確かめてください。</p>
      </ArticleSection>

      <ArticleSection id="site" title="このサイトの使い方">
        <ArticleTable
          caption="このサイトの3つの解き方"
          head={["解き方", "中身", "向いている使い方"]}
          rows={[
            [
              <Link key="p" href="/practice" className={LINK}>
                分野別の練習
              </Link>,
              "1つの分野から10問。時間の制限なし",
              "今の力を知る・苦手な分野を集中して解く",
            ],
            [
              <Link key="m" href="/mock" className={LINK}>
                模擬試験
              </Link>,
              "15の分野から、本番と同じ数で40問・75分",
              "本番の形で通して解き、時間の配り方を確かめる",
            ],
            ["1問ずつ", "1問解くたびに、すぐに解説を読める（無料の登録が必要）", "すき間の時間に少しずつ解く"],
          ]}
        />
        <Bullets
          items={[
            "模擬試験の画面では、マーカー・打ち消し線・メモを使えます。本番にメモ帳は持ち込めないので、使いすぎずに頭の中で追う練習もしておくとよいでしょう。",
            "解説には、どの選択肢がなぜ正しいか・誤りかを書いています。問題のコードは Python 3.14 で動かして確かめています。",
            "解説を読んだら、問題のコードを少し書きかえて動かすと、理解が深まります。",
          ]}
        />
        <p>
          模擬試験の第1回と、各分野の練習の第1回は、登録しなくても解けます。無料の登録をすると、すべての回と1問ずつのモードが使え、結果が記録に残ります。
          問題はこのサイトのオリジナルで、実際の試験問題ではありません。試験の最新の案内は
          <Ext href={SRC.examJissen.url}>協会の試験のページ</Ext>
          で確かめてください。
        </p>
        <ArticleCta title="まずは今の力を知る" href="/practice" label="分野別の練習の一覧へ">
          15の分野の第1回を1回ずつ解くと、時間をかける分野が見えてきます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
