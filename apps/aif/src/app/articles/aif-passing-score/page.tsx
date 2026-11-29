/*
  ================================================================
  /articles/aif-passing-score：合格点 700 の意味（スケールスコア・補整型・採点されない問題）（2026-11-29 の SEO の対策 C）
  ================================================================
  数字は AWS の試験ガイド（src/lib/aws-sources.ts）で確かめたものだけを書く。
  スケールスコアの計算方法は公開されていないので、「何問正解で合格」とは書かない（このサイトの模擬試験も正答率で示す）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-passing-score";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問 */
const FAQ: FaqItem[] = [
  {
    question: "AIF-C01 は何問正解すれば合格ですか？",
    answerText:
      "公表されていません。スコアは 100〜1,000 のスケールスコアで 700 以上が合格ですが、問題ごとの配点や換算の方法は公開されていないため、正解の数では言い切れません。",
  },
  {
    question: "苦手な分野があっても合格できますか？",
    answerText: "できます。分野ごとの合格点はなく、試験全体のスコアで合否が決まります（補整型の採点）。ただ、配点の大きい分野が苦手だと、全体のスコアにひびきます。",
  },
  {
    question: "分からない問題は空欄にしたほうがよいですか？",
    answerText: "いいえ。答えなかった問題は不正解になり、当て推量で答えても減点はありません。分からなくても、必ずどれかを選んでおきましょう。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.guideEn]}
      toc={[
        { id: "score", title: "スコアは 100〜1,000、合格は 700 以上" },
        { id: "compensatory", title: "分野ごとの足切りはない（補整型）" },
        { id: "unscored", title: "65問のうち15問は採点されない" },
        { id: "target", title: "練習での目標の立て方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 AI プラクティショナー（AIF-C01）の合格の基準は「スケールスコアで 700 以上」です。この記事では、700
        という数字の意味と、採点のしくみ、練習での目標の立て方を、AWS の試験ガイドをもとに説明します。
      </p>

      <ArticleSection id="score" title="スコアは 100〜1,000、合格は 700 以上">
        <p>
          結果は 100〜1,000 の「スケールスコア」で示され、700 以上で合格です。スケールスコアは、正解の数をそのまま点にしたものではなく、
          試験の版ごとの難しさの違いをならすために換算した点です。換算の方法は公開されていないため、「70% 正解すれば 700」のような計算はできません。
        </p>
      </ArticleSection>

      <ArticleSection id="compensatory" title="分野ごとの足切りはない（補整型）">
        <p>
          試験ガイドによると、分野ごとに合格点を取る必要はなく、試験全体で合格すればよい「補整型」の採点です。
          ある分野の点が低くても、ほかの分野でおぎなえます。ただし、配点の大きい分野（分野3：基盤モデルの応用 28%、分野2：GenAI の基礎 24%）を落とすと、
          おぎなうのが難しくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="unscored" title="65問のうち15問は採点されない">
        <p>
          65問のうち、採点されるのは 50問で、残りの 15問は、今後の試験に使えるかを確かめるための「採点されない問題」です。
          どれが採点されない問題かは分からないので、すべての問題に同じように取り組みます。
        </p>
        <Bullets
          items={[
            "答えなかった問題は不正解になる（空欄にしない）",
            "当て推量で答えても減点はない",
            "結果のレポートには、分野ごとの出来も示される（どの分野を伸ばすかの手がかりになる）",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="target" title="練習での目標の立て方">
        <p>
          このサイトの模擬試験は、本番のスコアへの換算はせず、65問すべてを採点して正答率で示します。換算の方法が公開されていないためです。
          目標にするなら、「どの回でも安定して高い正答率が取れる」「分野別の正答率に、極端に低い分野がない」ことをめざすとよいでしょう。
        </p>
        <p>
          分野別の正答率は、結果の画面とマイページで確かめられます。低い分野は「
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          」でくり返し解き、解説で理由まで確かめてください。
        </p>
        <ArticleCta title="分野別の正答率を確かめる" href="/sets/aif-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。結果の画面に、5つの分野ごとの正答率が出ます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
