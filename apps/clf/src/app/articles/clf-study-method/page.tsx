/*
  ================================================================
  /articles/clf-study-method：勉強の進め方（対象の人・範囲外のこと・このサイトの演習の使い方）（AWS-9）
  ================================================================
  対象の人と範囲外の作業は、AWS の日本語の試験ガイド（src/lib/aws-sources.ts。2026-12-03 に確認）で確かめたものだけを書く。
  勉強の順番は、このサイトからの提案（公式の決まりではない）であることが分かるように書く。
  問題の数（模擬試験 65問・90分、練習 10問）は、試験の設定（packages/cert-core の exam-spec.ts）から読む
  （回の作りを変えたときに、記事の数字だけが古くならないように）。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "clf-study-method";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** このサイトの試験の設定（模擬試験・練習の問題数と時間） */
const SPEC = specOf(SITE);

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "プログラミングの知識は必要ですか？",
    answerText: "試験ガイドでは、コーディングは試験の範囲外とされています。クラウドの考え方と、AWS の主なサービスの役割を理解しているかが問われます。",
  },
  {
    question: "このサイトの模擬試験は、何回分ありますか？",
    answerText:
      "トップと模擬試験の一覧のページで、今ある回を確かめられます。模擬試験の第1回と、各分野の練習の第1回は、登録しなくても解けます。無料の登録をすると、すべての回と1問ずつのモードが使えます。",
  },
  {
    question: "模擬試験は、いつごろ解くのがよいですか？",
    answerText:
      "最初に1回解いて今の力と苦手な分野を知り、分野別の練習で苦手をうめてから、別の回で力を確かめる使い方がおすすめです。同じ回を何度も解くと、答えを覚えてしまって力を測りにくくなります。",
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
        { id: "target", title: "試験の対象の人と、範囲外のこと" },
        { id: "steps", title: "勉強の進め方（このサイトからの提案）" },
        { id: "review", title: "解説の読み方と、まちがえた問題の解き直し" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 クラウドプラクティショナー（CLF-C02）は、AWS の認定の入口の試験です。この記事では、試験ガイドで対象の人と範囲を確かめたうえで、
        このサイトの模擬試験・分野別の練習・1問ずつを組み合わせた勉強の進め方を提案します。
      </p>

      <ArticleSection id="target" title="試験の対象の人と、範囲外のこと">
        <p>
          試験ガイドでは、対象を「AWS クラウドの設計・実装・運用の経験が 6か月以下の人」としています。
          前提として、次の4つの分野の知識を持っていることが望ましいとされています。
        </p>
        <Bullets items={["AWS クラウドの考え方", "AWS クラウドのセキュリティとコンプライアンス", "AWS の主なサービス", "AWS クラウドの経済性"]} />
        <p>一方で、次の作業は試験の範囲外です（試験ガイドより）。</p>
        <Bullets items={["コーディング", "クラウドのアーキテクチャの設計", "トラブルシューティング", "実装", "負荷テストとパフォーマンステスト"]} />
        <p>
          つまり、コマンドや設定の細かい手順よりも、「このサービスは何のためのものか」「この場面ではどれを選ぶか」を説明できることが大切です。
          分野ごとの要点は「
          <Link href="/articles/clf-domains" className={LINK}>
            CLF-C02 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="steps" title="勉強の進め方（このサイトからの提案）">
        <p>次の順番は、このサイトからの提案です。公式の決まった進め方ではありません。</p>
        <Bullets
          items={[
            <>
              <strong>1. 試験の全体を知る</strong>：形式と4つの分野を「
              <Link href="/articles/clf-overview" className={LINK}>
                CLF-C02 とは？
              </Link>
              」で確かめ、AWS の試験ガイドにも目を通す。
            </>,
            <>
              <strong>2. 分野別の練習で、分野ごとに解く</strong>：1つの分野から{SPEC.practice.total}問を、時間の制限なしで解く。
              配点の大きい分野3（34%）と分野2（30%）から始めると、効率よく点につながる。
            </>,
            <>
              <strong>3. 1問ずつで、まちがえた問題を解き直す</strong>：分野と出し方（まだ解いていない問題・まちがえた問題など）を選んで、
              1問ずつ解いてすぐに解説を読む（ログインして使う。登録は無料）。
            </>,
            <>
              <strong>4. 模擬試験で、本番と同じ条件で解く</strong>：{SPEC.mock.total}問・{SPEC.mock.minutes}分で通して解き、
              時間の配分と分野別の正答率を確かめる。
            </>,
            <>
              <strong>5. 苦手な分野にもどる</strong>：結果の画面とマイページの分野別の正答率を見て、低い分野の練習にもどる。
            </>,
          ]}
        />
        <ArticleCta title="分野別の練習から始める" href="/practice" label="分野別の練習の一覧へ">
          各分野の第1回は、登録しなくても解けます。全問に解説つきです。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="review" title="解説の読み方と、まちがえた問題の解き直し">
        <p>
          このサイトの解説は、正解の理由だけでなく、ほかの選択肢がなぜちがうのかも書いています。CLF-C02 では、役割の近いサービスどうし
          （たとえば、監視のサービスと監査のサービス）を区別できるかがよく問われるので、まちがえた選択肢の説明まで読むのがおすすめです。
        </p>
        <p>
          ログインすると、解いた記録が残り、「
          <Link href="/single?order=wrong" className={LINK}>
            まちがえた問題を解き直す
          </Link>
          」から、まちがえた問題だけをまとめて解き直せます。
        </p>
        <ArticleCta title="本番と同じ条件で力を確かめる" href="/sets/clf-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ {SPEC.mock.total}問・{SPEC.mock.minutes}分。結果の画面に、4つの分野ごとの正答率が出ます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
