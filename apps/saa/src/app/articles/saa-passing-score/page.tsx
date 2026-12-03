/*
  ================================================================
  /articles/saa-passing-score：合格点 720 の意味（換算スコア・補整型・採点されない問題）（2026-12-03 の AWS-9）
  ================================================================
  数字は AWS の試験ガイド（src/lib/aws-sources.ts。2026-12-03 に確かめた）に書かれていることだけを書く。
  換算スコアの計算方法は公開されていないので、「何問正解で合格」とは書かない（このサイトの模擬試験も正答率で示す）。
  このサイトの合格の目安（正答率 72%）は、試験の設定（packages/cert-core の SAA.passRate）から読み、「このサイトの目安」と必ず添える。
*/

import { PASS_RATE_NOTE } from "@study-shiken/cert-core/exam-spec";
import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "saa-passing-score";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 試験の設定（問題数・時間・このサイトの合格の目安） */
const SPEC = specOf(SITE);

/** よくある質問 */
const FAQ: FaqItem[] = [
  {
    question: "SAA-C03 は何問正解すれば合格ですか？",
    answerText:
      "公表されていません。スコアは 100〜1,000 の換算スコアで 720 以上が合格ですが、換算の方法は公開されていないため、正解の数では言い切れません。",
  },
  {
    question: "苦手な分野があっても合格できますか？",
    answerText:
      "できます。分野ごとの合否ラインはなく、試験全体のスコアで合否が決まります（補整型の採点）。ただ、配点の大きい分野が苦手だと、全体のスコアにひびきます。",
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
      sources={[SRC.guideJa, SRC.certJa]}
      toc={[
        { id: "score", title: "スコアは 100〜1,000、合格は 720 以上" },
        { id: "compensatory", title: "分野ごとの足切りはない（補整型）" },
        { id: "unscored", title: "65問のうち15問は採点されない" },
        { id: "target", title: "練習での目標の立て方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）の合格の基準は「換算スコアで 720 以上」です。この記事では、720
        という数字の意味と、採点のしくみ、練習での目標の立て方を、AWS の試験ガイドをもとに説明します。
      </p>

      <ArticleSection id="score" title="スコアは 100〜1,000、合格は 720 以上">
        <p>
          結果は 100〜1,000 の「換算スコア（スケールスコア）」で示され、720 以上で合格です。試験ガイドによると、換算スコアを使うのは、
          試験の版によって難しさが少しちがうことがあり、それをならすためです。換算の方法は公開されていないため、「72% 正解すれば 720」のような計算はできません。
        </p>
      </ArticleSection>

      <ArticleSection id="compensatory" title="分野ごとの足切りはない（補整型）">
        <p>
          試験ガイドによると、採点は「補整スコアリングモデル（補整型）」で、分野（セクション）ごとの合否ラインはなく、試験全体のスコアで合否が決まります。
          ある分野の点が低くても、ほかの分野でおぎなえます。ただし、配点の大きい分野（分野1：セキュアなアーキテクチャの設計 30%、分野2：レジリエントなアーキテクチャの設計 26%）を落とすと、
          おぎなうのが難しくなります。
        </p>
        <p>
          スコアレポートには、分野ごとの出来を示す表が付くことがあります。得意・不得意を知る手がかりになりますが、試験ガイドは「解釈には注意して」と案内しています。
        </p>
      </ArticleSection>

      <ArticleSection id="unscored" title="65問のうち15問は採点されない">
        <p>
          65問のうち、スコアに入るのは 50問で、残りの 15問は、今後の試験に使えるかを確かめるための「採点されない問題」です。
          どれが採点されない問題かは分からないので、すべての問題に同じように取り組みます。
        </p>
        <Bullets
          items={[
            "答えなかった問題は不正解になる（空欄にしない）",
            "当て推量で答えても減点はない",
            "時間は130分。65問なら、1問あたり2分ほどの計算になる",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="target" title="練習での目標の立て方">
        <p>
          このサイトの模擬試験は、本番のスコアへの換算はせず、{SPEC.mock.total}問すべてを採点して正答率で示します。換算の方法が公開されていないためです。
          結果の画面では、正答率 {SPEC.passRate}% を「{PASS_RATE_NOTE}」として出しています（本番の合格点ではありません）。
          目標にするなら、「どの回でも安定してこの目安をこえる」「分野別の正答率に、極端に低い分野がない」ことをめざすとよいでしょう。
        </p>
        <p>
          分野別の正答率は、結果の画面とマイページで確かめられます。低い分野は「
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          」でくり返し解き、解説で理由まで確かめてください。
        </p>
        <ArticleCta title="分野別の正答率を確かめる" href="/sets/saa-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ {SPEC.mock.total}問・{SPEC.mock.minutes}分。結果の画面に、4つの分野ごとの正答率が出ます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
