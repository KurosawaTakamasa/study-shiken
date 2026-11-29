/*
  ================================================================
  /articles/kiso-study-plan：共通テスト 生物基礎の勉強の進め方（このサイトを使った4つの段階の提案）
  ================================================================
  ここに書く進め方（用語 → 章別の練習 → 模擬試験 → 苦手な章へ戻る）は、このサイトの使い方の提案で、
  大学入試センターの公式の勉強法ではない。読む人に分かるよう、本文の最初にそう書く。
  ■ 事実をどこで確かめたか
    - 試験の時間・配点 … 大学入試センターの令和9年度の実施要項（src/lib/exam-facts.ts の FACT_SOURCES）
    - 「分野の偏りが小さい」「範囲を絞る対策には向かない」… 授業資料の過去問分析.md・大学入試の傾向_生物基礎.md（傾向）
    - 章とレクチャーの番号 … 授業資料の カリキュラム.md（第1〜6章、1-1 などの番号）
    - 模擬試験の目安の時間・選べる時間・満点 … packages/bio-core/src/sets.ts（MOCK_MINUTES など）から読んで表示する
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { FACT_SOURCES } from "@/lib/exam-facts";
import { MOCK_MINUTE_OPTIONS, MOCK_MINUTES, MOCK_TOTAL_POINTS } from "@study-shiken/bio-core/sets";

const SLUG = "kiso-study-plan";
/* 題名・説明は src/lib/articles.ts の ARTICLES から読む（一覧・sitemap と食い違わないように） */
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/*
  模擬試験で選べる時間のうち、目安（MOCK_MINUTES）でないもの（今は 60分）。
  「30分を目安、60分も選べる」の「60分」を、決まり（sets.ts）から作るため
*/
const OTHER_MINUTES = MOCK_MINUTE_OPTIONS.filter((m) => m !== MOCK_MINUTES).join("分・");

/** 章の名前（授業資料の第1〜6章。カリキュラム.md と packages/bio-core/src/fields.ts の名前） */
const CHAPTERS = [
  "生物の特徴",
  "遺伝子とその働き",
  "ヒトの体の調節",
  "免疫",
  "植生と遷移",
  "生態系とその保全",
] as const;

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "どの章から始めればよいですか？",
    answerText:
      "授業の順番どおり、第1章から始めるのがおすすめです。第1章の細胞・ATP・酵素は、あとの章でも使うからです。授業で習った章から復習する使い方もできます。",
  },
  {
    question: "模擬試験は、何回解けばよいですか？",
    answerText:
      "決まった回数はありません。1回解いたら、正答率の低い章の用語と章別の練習に戻り、もう一度別の回を解く、というくり返しをおすすめします。",
  },
  {
    question: "苦手な章だけ勉強すれば十分ですか？",
    answerText:
      "これまでの本試験では、6つの章がどれも1回あたり7〜10点ほど出ていて、大きな偏りはありませんでした。苦手な章を中心にしながらも、ほかの章も時々見直すのが安全です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked="2026年11月29日"
      sources={[
        ...FACT_SOURCES,
        { label: "授業資料「生物基礎」カリキュラム.md（第1〜6章とレクチャーの番号）" },
        { label: "授業資料「生物基礎」共通テスト対策/過去問分析.md（「要点」「分野別の出題」）" },
        { label: "授業資料「生物基礎」参考資料/大学入試の傾向_生物基礎.md（「要点」の1）" },
      ]}
      toc={[
        { id: "overview", title: "4つの段階の全体" },
        { id: "words", title: "段階1・2：用語を覚えて、章ごとに解く" },
        { id: "mock", title: "段階3：模擬試験で時間をはかって解く" },
        { id: "back", title: "段階4：苦手な章へ戻る" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        共通テストの生物基礎は、2つの出題範囲を合わせて60分、生物基礎は50点の試験です（大学入試センターの令和9年度の実施要項）。
        この記事では、このサイトを使った勉強の進め方を4つの段階で提案します。大学入試センターの公式の勉強法ではなく、このサイトの使い方の一つの例です。
        試験の全体の形は「
        <Link href="/articles/kyotsu-kiso-overview" className={LINK}>
          共通テスト「生物基礎」とは？
        </Link>
        」にまとめています。
      </p>

      <ArticleSection id="overview" title="4つの段階の全体">
        <ArticleTable
          caption="このサイトでの進め方（提案）"
          head={["段階", "すること", "使うページ"]}
          rows={[
            ["1. 用語", "章ごとに用語の意味を覚える", <Link key="w" href="/words" className={LINK}>用語</Link>],
            ["2. 章別の練習", "覚えた章の問題を、時間を気にせず解く", <Link key="p" href="/practice" className={LINK}>章別の練習</Link>],
            ["3. 模擬試験", `共通テストの形で、${MOCK_MINUTES}分を目安に解く`, <Link key="m" href="/mock" className={LINK}>模擬試験</Link>],
            ["4. 苦手な章へ戻る", "正答率の低い章の用語と練習に戻る", "用語・章別の練習"],
          ]}
        />
        <p>
          授業資料の分析では、これまでの本試験は6つの章（分野）から大きな偏りなく出ていて、「範囲を絞る」対策には向かない試験でした（公式の決まりではなく、傾向です）。
          そのため、1〜2の段階を第1章から第6章までひととおり進めてから、3の模擬試験に進むのがおすすめです。
        </p>
      </ArticleSection>

      <ArticleSection id="words" title="段階1・2：用語を覚えて、章ごとに解く">
        <p>章は、授業資料の第1〜6章と同じ分け方です。</p>
        <ul className="list-disc space-y-1 pl-6">
          {CHAPTERS.map((name, i) => (
            <li key={name}>
              <Link href={`/words/chapter/${i + 1}`} className={LINK}>
                第{i + 1}章 {name}
              </Link>
              の用語
            </li>
          ))}
        </ul>
        <p>
          まず、1つの章の用語をカードと4択クイズで覚えます（くわしくは「
          <Link href="/articles/kiso-word-memorize" className={LINK}>
            用語の覚え方
          </Link>
          」）。次に、同じ章の
          <Link href="/practice" className={LINK}>
            章別の練習
          </Link>
          を解きます。章別の練習には時間の制限がないので、1問ずつ解説を読みながら進められます。まちがえた問題は、解説で理由を確かめましょう。
        </p>
        <p>
          用語や問題に付いている「1-6」のような番号は、授業のレクチャーの番号です。Udemy の講座と YouTube のショート動画でも同じ番号を使っているので、
          分からないところは、同じ番号のレクチャーに戻って確かめられます。
        </p>
      </ArticleSection>

      <ArticleSection id="mock" title="段階3：模擬試験で時間をはかって解く">
        <p>
          ひととおり章を進めたら、
          <Link href="/mock" className={LINK}>
            模擬試験
          </Link>
          で、共通テストと同じ形（3つの大問、各 A・B）の問題を通して解きます。満点は本番と同じ{MOCK_TOTAL_POINTS}点です。
        </p>
        <p>
          本番は2つの出題範囲を合わせて60分で、1つあたりの時間は決まっていません。このサイトでは、生物基礎1つを解く目安として{MOCK_MINUTES}分にしています。
          はじめは時間を気にせず解きたいときは、始める前に{OTHER_MINUTES}分も選べます。
        </p>
        <p>
          グラフや実験の問題で時間がかかるときは、「
          <Link href="/articles/graph-experiment-reading" className={LINK}>
            グラフ・実験の問題の読み取り方
          </Link>
          」の手順も見てみてください。
        </p>
      </ArticleSection>

      <ArticleSection id="back" title="段階4：苦手な章へ戻る">
        <p>
          模擬試験の結果では、得点と正答率に加えて、分野ごとの正答率が分かります（分野1〜6は、このサイトの第1〜6章と同じです）。正答率の低い章を見つけたら、その章の用語と章別の練習に戻り、
          もう一度、別の回の模擬試験を解いてみましょう。
        </p>
        <p>
          なお、このサイトでは、模擬試験の得点を「本番の何点に当たるか」に換算していません。共通テストの平均点は年によって大きく変わるためです。
          点数そのものより、苦手な章を見つけて減らしていくことに使ってください。
        </p>
        <ArticleCta title="まずは第1章の用語から" href="/words/chapter/1" label="第1章の用語を見る">
          第1章「生物の特徴」の要点は「
          <Link href="/articles/kiso-ch1-points" className={LINK}>
            第1章の要点
          </Link>
          」にもまとめています。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
