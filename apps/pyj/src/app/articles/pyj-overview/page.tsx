/*
  ================================================================
  /articles/pyj-overview：Python 3 エンジニア認定実践試験とは（形式・問題数・合格ライン・受験料・申込のしかた）
  ================================================================
  数字は、協会の実践試験のページ（src/lib/sources.ts の SRC.examJissen）で 2026-12-15 に確かめたものだけです。

  ■ 書かないこと（公式のページに書かれていない・確かめられなかったもの）
    - 合格率・受験者数の数字（公開されていない。「公開されていない」とだけ書く）
    - 再受験の決まり、結果がいつ・どう分かるか、申込の画面の手順（申込先の案内で確かめてもらう）
    - 主教材の中身（文・例・コード）。書名と章の名前だけを使う
    - 対象の Python の版（試験のページには書かれていない。このサイトが 3.14 で確かめていることだけを書く）
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/sources";

const SLUG = "pyj-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "合格率はどのくらいですか？",
    answerText: "協会は、実践試験の受験者数と合格率の数字を公開していません（2026年12月15日に試験のページで確かめました）。",
  },
  {
    question: "いつ受けられますか？",
    answerText:
      "通年で受けられます。全国のオデッセイコミュニケーションズの CBT テストセンターで、パソコンで受ける試験です。申込はオデッセイコミュニケーションズで受け付けています。",
  },
  {
    question: "2026年12月1日の主教材の切り替えで、何が変わりましたか？",
    answerText:
      "主教材が『改訂新版 Python実践レシピ』（技術評論社）に変わり、試験の問題も同じ日から改訂新版に合わせた出題になりました。章ごとの問題数と、出題されない節の表も新しくなっています。",
  },
  {
    question: "どの版の Python の試験ですか？",
    answerText:
      "試験のページには、対象の Python の版は書かれていません。このサイトでは、問題のコードを Python 3.14 で動かして確かめています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.examJissen, SRC.material, SRC.examList]}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "format", title: "試験の形式と合格ライン" },
        { id: "fee", title: "受験料と申込のしかた" },
        { id: "material", title: "主教材と、2026年12月1日からの出題" },
        { id: "range", title: "出題の範囲" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Python 3 エンジニア認定実践試験は、一般社団法人Pythonエンジニア育成推進協会が行う、Python の試験です。
        この記事では、試験の形式・合格ライン・受験料・申込のしかたを、協会の公式のページの情報でまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          言語の仕様・クラス・型ヒントのほか、テキストや日付の処理・ファイル・データの形式・テスト・デバッグなど、
          Python の標準ライブラリを実際に使う力を問う試験です。出題の範囲は、主教材の章ごとに決まっています。
        </p>
        <p>
          同じ協会には、文法の基礎を問う基礎試験もあります。違いは
          <Link href="/articles/pyj-vs-kiso" className={LINK}>
            実践試験と基礎試験の違い
          </Link>
          の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式と合格ライン">
        <ArticleTable
          caption="実践試験の形式（2026年12月15日に協会の試験のページで確認）"
          head={["項目", "内容"]}
          rows={[
            ["試験時間", "75分"],
            ["問題数", "40問（すべて選択問題）"],
            ["合格ライン", "正答率 70%（700点）"],
            ["受ける場所", "全国のオデッセイコミュニケーションズ CBT テストセンター"],
            ["受けられる日", "通年"],
            ["持ち込み", "筆記用具・メモ帳とも禁止（CBT のため）"],
          ]}
        />
        <Bullets
          items={[
            "CBT（Computer Based Testing）は、テストセンターのパソコンで問題を読み、画面で答えを選ぶ試験です。",
            "75分で40問なので、1問あたりの時間は平均で約1分50秒です。",
            "900点以上を取った人は「Python Super Engineer」を名乗れると、試験のページに書かれています。",
            "受験者数と合格率の数字は公開されていません。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="fee" title="受験料と申込のしかた">
        <ArticleTable
          caption="受験料（税別）"
          head={["区分", "受験料"]}
          rows={[
            ["一般", "12,000円"],
            ["学割", "6,000円"],
          ]}
        />
        <p>
          申込は、試験を行うオデッセイコミュニケーションズで受け付けています。申込の方法や学割の細かい条件は、
          同社に問い合わせるよう試験のページに書かれています。受ける前に、
          <Ext href={SRC.examJissen.url}>協会の試験のページ</Ext>
          から申込先の案内を開いて、最新の内容を確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="material" title="主教材と、2026年12月1日からの出題">
        <p>
          実践試験の主教材は、技術評論社の『Python実践レシピ』です。2026年12月1日から、主教材が
          『改訂新版 Python実践レシピ』に変わり、試験の問題も同じ日から改訂新版に合わせた出題になりました。
        </p>
        <p>
          そのため、12月1日より前の範囲の表や、古い版をもとにした教材・問題集は、今の範囲と合わないところがあります。
          今の章ごとの問題数と、出題されない節は、協会の試験のページの表で確かめられます。
        </p>
        <p>
          試験のページには、対象の Python の版は書かれていません。このサイトでは、問題のコードを Python 3.14 で動かして確かめています。
          3.14 で変わったところは
          <Link href="/articles/pyj-python314" className={LINK}>
            Python 3.14 で変わったところ
          </Link>
          の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="range" title="出題の範囲">
        <p>
          主教材の19の章のうち、問題が出るのは15の章で、章ごとの問題数が決まっています。いちばん多いのは
          「Pythonの言語仕様」（7問）で、次が「データ型とアルゴリズム」（5問）、「テキストの処理」（4問）です。
          「数値の処理」「データ圧縮とアーカイブと永続化」「HTML/XMLを扱う」「並行処理、並列処理」の4つの章からは出題されません。
        </p>
        <p>
          章ごとの数と、章の中で出題されない節は、
          <Link href="/articles/pyj-chapters" className={LINK}>
            出題範囲：章ごとの問題数
          </Link>
          の記事に表でまとめています。
        </p>
        <ArticleCta title="まずは1回解いてみる" href="/practice" label="分野別の練習の一覧へ">
          このサイトでは、15の分野ごとに10問の練習ができます。各分野の第1回は登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
