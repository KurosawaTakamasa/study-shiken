/*
  ================================================================
  /articles/joho1-study-plan：共通テスト「情報Ⅰ」の勉強法（時期ごとの進め方と分野の配分）
  ================================================================
  試験までの時期ごとにやること、配点から考える分野の配分、このサイトの模擬試験・論点の練習・用語の使い分けを提案する記事です。
  日程・試験時間・配点は大学入試センターの資料（src/lib/exam-facts.ts と実施要項）で 2026-11-29 に確かめたものだけを書きます。
  大問ごとの配点は公式の発表ではなく、これまでの試験の形（docs/spec/12-joho1.md 3-2）なので、そう分かるように書いています。
  時間の配分などは、事実ではなく「提案」なので、本文でも「目安の一例」と断っています。
*/

import Link from "next/link";

import {
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type FaqItem,
  type Source,
} from "@/components/article/ArticlePage";
import { articleMetadata, formatArticleDate } from "@/lib/articles";
import { FACTS_CHECKED, SOURCES } from "@/lib/exam-facts";

const SLUG = "joho1-study-plan";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** この記事の出典（すべて 2026-11-29 に中身を確かめた） */
const ARTICLE_SOURCES: Source[] = [
  { label: SOURCES.r9.title, url: SOURCES.r9.url },
  {
    label: "令和9年度 大学入学共通テスト実施要項（大学入試センター・PDF）",
    url: "https://www.dnc.ac.jp/albums/abm.php?d=753&f=abm00017382.pdf",
  },
  { label: SOURCES.method.title, url: SOURCES.method.url },
  { label: SOURCES.policy.title, url: SOURCES.policy.url },
];

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "プログラミングが苦手でも、情報Ⅰで点は取れますか？",
    answerText:
      "取れる部分は多くあります。これまでの試験では、プログラムの大問（第3問）は25点で、残りはデータの活用・情報デザイン・ネットワーク・情報社会などです。ただし、プログラムを読む力は第3問以外でも役に立つので、短いプログラムのトレースから少しずつ慣れておくのがおすすめです。",
  },
  {
    question: "模擬試験は何回くらい解けばいいですか？",
    answerText:
      "回数より、解いたあとの見直しが大切です。間違えた空欄の解説を読み、その論点を論点の練習でくり返してから、次の回に進むと、同じ間違いを減らせます。",
  },
  {
    question: "用語の暗記だけで対策できますか？",
    answerText:
      "用語の知識だけで答えられる小問もありますが、多くは資料やプログラム、グラフを読んでその場で考える問題です。用語は「読むための道具」として覚え、問題を解く練習とあわせて進めるのが効果的です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={formatArticleDate(FACTS_CHECKED)}
      sources={ARTICLE_SOURCES}
      toc={[
        { id: "first", title: "まず試験の形を知る" },
        { id: "balance", title: "配点から考える分野の配分" },
        { id: "timeline", title: "試験までの時期ごとの進め方" },
        { id: "tools", title: "模擬試験・論点の練習・用語の使い分け" },
        { id: "time", title: "60分の時間の使い方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        共通テスト「情報Ⅰ」は、知識を覚えるだけでなく、資料・プログラム・グラフを読んでその場で考える力が問われる試験です。この記事では、試験までの時期ごとにやること、分野の配分、このサイトの使い方を提案します。
      </p>

      <ArticleSection id="first" title="まず試験の形を知る">
        <Bullets
          items={[
            "2027年の本試験は1月16日（土）・17日（日）。情報Ⅰは2日め（17日）の17:00〜18:00（大学入試センターの実施要項）",
            "試験時間と配点は60分・100点（「出題教科・科目の出題方法等」）",
            "プログラムは、大学入試センター独自の表記で出題される（「問題作成方針」）",
          ]}
        />
        <p>
          試験の形のくわしい説明は「
          <Link href="/articles/joho1-overview" className={LINK}>
            共通テスト「情報Ⅰ」とは？
          </Link>
          」にまとめています。最初に1回、
          <Link href="/mock" className={LINK}>
            模擬試験
          </Link>
          を時間どおりに解いてみると、どこに時間がかかるか、どの分野が苦手かが分かり、勉強の計画を立てやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="balance" title="配点から考える分野の配分">
        <p>
          公式の発表ではありませんが、これまでの試験では次の形が続いています。2027年も同じとは限らない点に気をつけながら、配分の目安にします。
        </p>
        <ArticleTable
          caption="これまでの試験の大問の形と、勉強の重み（公式の発表ではありません）"
          head={["大問", "配点", "勉強のポイント"]}
          rows={[
            ["第1問", "20点", "4つの分野の小問。用語と基本の計算を確実に"],
            ["第2問 A・B", "30点", "初めて見るしくみやシミュレーションの説明を、図と文から読み取る"],
            ["第3問", "25点", "プログラム表記を読み、トレースし、空欄を埋める"],
            ["第4問", "25点", "箱ひげ図・散布図・回帰直線などのグラフを正しく読む"],
          ]}
        />
        <p>
          第3問と第4問で半分の50点になるので、<strong>プログラムとデータの活用には、勉強の時間を多めに配る</strong>のがおすすめです。読み方の基本は「
          <Link href="/articles/joho1-program-notation" className={LINK}>
            プログラム表記の読み方
          </Link>
          」と「
          <Link href="/articles/joho1-data-analysis" className={LINK}>
            データの活用の頻出テーマ
          </Link>
          」、第1問・第2問で出やすい知識は「
          <Link href="/articles/joho1-design-network" className={LINK}>
            情報デザインとネットワークの頻出テーマ
          </Link>
          」で確かめられます。
        </p>
      </ArticleSection>

      <ArticleSection id="timeline" title="試験までの時期ごとの進め方">
        <ArticleTable
          caption="時期ごとの進め方（目安の一例）"
          head={["時期", "やること"]}
          rows={[
            [
              "試験まで2か月以上",
              "模擬試験を1回解いて苦手を知る。プログラム表記の決まりと、四分位数・相関係数などの基本を、論点の練習で1つずつ固める",
            ],
            [
              "試験まで1〜2か月",
              "苦手な論点をくり返す。プログラムはトレースの表を書きながら解く。週に1回は模擬試験を通して解き、見直す",
            ],
            ["最後の2週間", "本番と同じ60分で通して解き、時間の配分を決める。間違えた論点と用語を見直す"],
            ["前の日・当日", "新しいことは増やさず、用語と、自分が間違えやすい点（添字の始まりなど）を確かめる"],
          ]}
        />
        <p>
          共通テストでは、ほかの科目の勉強も同時に進めることになります。情報Ⅰは2日めの最後の科目なので、模擬試験を解くときに、夕方の疲れた時間で集中を保てるかも確かめておくと安心です。
        </p>
      </ArticleSection>

      <ArticleSection id="tools" title="模擬試験・論点の練習・用語の使い分け">
        <ArticleTable
          caption="このサイトの3つの使い方"
          head={["使うもの", "向いていること"]}
          rows={[
            [
              <Link key="mock" href="/mock" className={LINK}>
                模擬試験
              </Link>,
              "本番と同じ60分・100点、第1問〜第4問の形で、時間の配分と全体の力を確かめる",
            ],
            [
              <Link key="practice" href="/practice" className={LINK}>
                論点の練習
              </Link>,
              "「配列と添字」「箱ひげ図」など1つの論点の短い問題を、時間の制限なしでくり返す",
            ],
            [
              <Link key="words" href="/words" className={LINK}>
                用語の一覧
              </Link>,
              "問題文や解説に出てきた用語の意味を、短い説明で確かめる",
            ],
          ]}
        />
        <p>
          おすすめの流れは、<strong>模擬試験で苦手を見つける → 論点の練習でくり返す → 用語で知識を補う → 次の模擬試験で確かめる</strong>、のくり返しです。とくに出題の多い論点から始めるなら、「
          <Link href="/topics/P01" className={LINK}>
            配列と添字
          </Link>
          」「
          <Link href="/topics/A02" className={LINK}>
            箱ひげ図と四分位数
          </Link>
          」「
          <Link href="/topics/A01" className={LINK}>
            散布図と相関係数
          </Link>
          」「
          <Link href="/topics/P05" className={LINK}>
            トレース
          </Link>
          」がよい入り口です。
        </p>
      </ArticleSection>

      <ArticleSection id="time" title="60分の時間の使い方">
        <p>60分で4つの大問を解くので、1つに時間をかけすぎないことが大切です。次は目安の一例です。</p>
        <Bullets
          items={[
            "第1問（小問）は短めに。迷った小問は印を付けて先へ進む",
            "第2問は、図と説明を読む時間を見込んでおく",
            "第3問・第4問は配点が大きく読む量も多いので、それぞれ15分前後を残しておく",
            "最後の数分で、印を付けた問題と、マークのずれがないかを見直す",
          ]}
        />
        <p>
          自分に合う配分は、模擬試験を何回か解くうちに分かってきます。解き終わったら、大問ごとにかかった時間をメモしておくと、次の回の配分を決めやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
