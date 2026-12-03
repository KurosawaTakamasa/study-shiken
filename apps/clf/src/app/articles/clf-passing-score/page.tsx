/*
  ================================================================
  /articles/clf-passing-score：合格点 700 の意味（スケールスコア・補整型・採点されない15問）（AWS-9）
  ================================================================
  数字は AWS の日本語の試験ガイド（src/lib/aws-sources.ts。2026-12-03 に確認）で確かめたものだけを書く。
  スケールスコアの計算方法は公開されていないので、「何問正解で合格」とは書かない（このサイトの模擬試験も正答率で示す）。
  「正答率 70%」は、このサイトの目安であって本番の基準ではないことを、トップの「よくある質問」（src/lib/faq.ts）と同じく書き分ける。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "clf-passing-score";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "CLF-C02 は何問正解すれば合格ですか？",
    answerText:
      "公表されていません。スコアは 100〜1,000 のスケールスコアで 700 以上が合格ですが、換算の方法は公開されていないため、正解の数では言い切れません。",
  },
  {
    question: "苦手な分野があっても合格できますか？",
    answerText:
      "できます。分野ごとの合格点はなく、試験全体のスコアで合否が決まります（補整型の採点）。ただ、配点の大きい分野が苦手だと、全体のスコアにひびきます。",
  },
  {
    question: "分からない問題は空欄にしたほうがよいですか？",
    answerText: "いいえ。答えなかった問題は不正解になり、当て推量で答えても減点はありません。分からなくても、どれかを選んでおくほうがよいです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.certJa]}
      toc={[
        { id: "score", title: "スコアは 100〜1,000、合格は 700 以上" },
        { id: "compensatory", title: "分野ごとの足切りはない（補整型）" },
        { id: "unscored", title: "65問のうち15問は採点されない" },
        { id: "target", title: "練習での目標の立て方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 クラウドプラクティショナー（CLF-C02）の合格の基準は「スケールスコアで 700 以上」です。この記事では、700
        という数字の意味と、採点のしくみ、練習での目標の立て方を、AWS の試験ガイドをもとに説明します。
      </p>

      <ArticleSection id="score" title="スコアは 100〜1,000、合格は 700 以上">
        <p>
          結果は 100〜1,000 の「スケールスコア（換算スコア）」で示され、700 以上で合格です。試験ガイドによると、試験の版によって難しさが少し違うことがあるため、
          それをならすために換算したスコアを使っています。換算の方法は公開されていないため、「70% 正解すれば 700」のような計算はできません。
        </p>
      </ArticleSection>

      <ArticleSection id="compensatory" title="分野ごとの足切りはない（補整型）">
        <p>
          試験ガイドによると、採点は「補整型」で、分野ごとの合格ラインはなく、試験全体のスコアで合否が決まります。
          ある分野の点が低くても、ほかの分野でおぎなえます。ただし、配点の大きい分野（分野3：クラウドテクノロジーとサービス 34%、
          分野2：セキュリティとコンプライアンス 30%）を落とすと、おぎなうのが難しくなります。
        </p>
        <p>
          スコアのレポートには、分野ごとの出来を示す表が付くことがあります。どの分野を伸ばすかの手がかりになりますが、
          試験ガイドは「分野ごとの結果は注意して読むように」と案内しています（分野によって問題の数が違うためです）。
        </p>
      </ArticleSection>

      <ArticleSection id="unscored" title="65問のうち15問は採点されない">
        <p>
          65問のうち、スコアに影響するのは 50問で、残りの 15問は、今後の試験に使えるかを確かめるための「採点されない問題」です。
          どれが採点されない問題かは分からないので、すべての問題に同じように取り組みます。
        </p>
        <Bullets
          items={[
            "答えなかった問題は不正解になる（空欄にしない）",
            "当て推量で答えても減点はない",
            "時間の配分は「90分で65問」で考える（採点されない問題も見分けられないため）",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="target" title="練習での目標の立て方">
        <p>
          このサイトの模擬試験は、本番のスコアへの換算はせず、65問すべてを採点して正答率で示します。換算の方法が公開されていないためです。
          合格の目安には、正答率 70% を「このサイトの目安」として出しています（本番の基準ではありません）。
          目標にするなら、「どの回でも安定して目安をこえる」「分野別の正答率に、極端に低い分野がない」ことをめざすとよいでしょう。
        </p>
        <p>
          分野別の正答率は、結果の画面とマイページで確かめられます。低い分野は「
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          」でくり返し解き、解説で理由まで確かめるのがおすすめです。
        </p>
        <ArticleCta title="分野別の正答率を確かめる" href="/sets/clf-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。結果の画面に、4つの分野ごとの正答率が出ます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
