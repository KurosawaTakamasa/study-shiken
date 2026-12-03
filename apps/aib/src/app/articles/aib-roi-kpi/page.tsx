/*
  ================================================================
  /articles/aib-roi-kpi：AIB-C01 の AI の価値の測り方（KPI・ベースライン・ROI・コスト）── 分野2
  ================================================================
  試験ガイドのタスク 2.2 の中身、Pricing Calculator・Cost Explorer のできること、Amazon Bedrock の料金の選び方の名前は、
  AWS の公式のページ（src/lib/aws-sources.ts）で 2026-12-03 に確かめたものだけを書く。
  下書きと確かめたことの記録は docs/research/aws-aib/articles/aib-roi-kpi.md。

  ■ 公式の値ではないもの（本文で書き分ける）
    - ROI の式は、説明のための一般的な考え方の一例（試験ガイドに式は書かれていない）
    - 「よくない KPI の型」などの判断の型は、公式のサンプル問題の傾向（docs/research/aws-aib/sample-trends-2026-12-03.md）を
      このサイトの言葉にしたもの。サンプルの問題文・場面は写さない
  料金の金額は書かない（変わりやすく、試験でも金額は問われないため）。
*/

import Link from "next/link";

import { ArticleCta, ArticlePage, ArticleSection, ArticleTable, Bullets } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aib-roi-kpi";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideDomain2, SRC.guideInScope, SRC.pricingCalculator, SRC.costExplorer, SRC.bedrockPricing]}
      toc={[
        { id: "guide", title: "試験ガイドのタスク 2.2" },
        { id: "kpi", title: "KPI：その業務の成果を測る" },
        { id: "baseline", title: "ベースライン：入れる前に測る" },
        { id: "roi", title: "ROI：投資に対して何が返ってきたか" },
        { id: "leading", title: "先行指標：成果が出る前の手がかり" },
        { id: "cost", title: "コストの管理と道具" },
        { id: "summary", title: "まとめ：価値の測り方の型" },
      ]}
    >
      <p>
        AWS 認定 AI Business Strategist（AIB-C01）でいちばん配点が大きいのは、分野2「AI 戦略とビジネス価値の創造」（28%）です。
        その中のタスク 2.2 は「AI のビジネス価値を測って示す」こと。この記事では、KPI・ベースライン・ROI・先行指標・コストの道具について、
        試験で問われる考え方を整理します。
      </p>

      <ArticleSection id="guide" title="試験ガイドのタスク 2.2">
        <p>試験ガイドでは、タスク 2.2 に次の5つのスキルが挙がっています（要旨）。</p>
        <ArticleTable
          caption="AIB-C01 のタスク 2.2 のスキル"
          head={["スキル", "内容"]}
          rows={[
            ["2.2.1", "AI の取り組みの KPI を決める。目に見える効果（費用の削減、売上の増加）と、見えにくい効果（顧客満足、社員の生産性）の両方"],
            ["2.2.2", "AI を入れる前に、基準となる値（ベースライン）を測っておく"],
            ["2.2.3", "時間の節約・費用の削減・売上の増加・生産性の向上などを含めて、ROI を計算する"],
            ["2.2.4", "成功を前もって示す先行指標を見つける"],
            ["2.2.5", "費用の計画と最適化など、基本的なコスト管理を行う"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="kpi" title="KPI：その業務の成果を測る">
        <p>
          KPI（重要業績評価指標）は、AI の取り組みがうまくいっているかを判断するための指標です。試験で大事なのは、その業務の成果を表す指標を選ぶことです。
        </p>
        <ArticleTable
          caption="目に見える効果と、見えにくい効果の例"
          head={["種類", "例"]}
          rows={[
            ["目に見える効果", "問い合わせ1件あたりの対応の費用、処理にかかる時間、売上、成約率"],
            ["見えにくい効果", "顧客満足度、社員の満足度、社員1人あたりの生産性"],
          ]}
        />
        <p>見えにくい効果も、アンケートの点数などで数字にしておくと、あとで比べられます。反対に、次のような指標は KPI に向きません。</p>
        <Bullets
          items={[
            "投入した資源：AI のチームの人数、使った予算、作ったモデルの数は、成果ではありません。",
            "インフラの指標だけ：サーバーの使用率や処理できたリクエストの数は、事業の成果とは直接つながりません。",
            "モデルの正解率だけ：正解率が高くても、業務の時間や費用が変わらなければ、価値は示せません。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="baseline" title="ベースライン：入れる前に測る">
        <p>
          ベースラインは、AI を入れる前の値です。これがないと、AI を入れたあとに数字がよくなっても、AI のおかげかどうかを示せません。
        </p>
        <Bullets
          items={[
            "問い合わせの対応時間を減らしたいなら、今の平均の対応時間を先に測る",
            "ベースラインには、KPI と同じ「その業務の成果」の指標を使う",
            "季節による変化などがある業務では、ある程度の期間をとって測る",
          ]}
        />
        <p>「導入したあとで、効果の測り方を考える」という選択肢は、順番が逆です。測る指標と今の値は、始める前に決めておきます。</p>
      </ArticleSection>

      <ArticleSection id="roi" title="ROI：投資に対して何が返ってきたか">
        <p>
          ROI（投資利益率）は、かけた費用に対して、どれだけの効果が返ってきたかを示します。一般的な考え方の一例は
          「（AI で得られた効果の金額 − AI にかかった費用）÷ AI にかかった費用」です（試験ガイドに式は書かれていません）。
        </p>
        <p>試験ガイドは「包括的な枠組みで」計算することを挙げています。効果も費用も、もれなく数えることが大切です。</p>
        <ArticleTable
          caption="ROI で数えるもの"
          head={["数えるもの", "例"]}
          rows={[
            ["効果", "時間の節約、費用の削減、売上の増加、生産性の向上"],
            ["費用", "AI のサービスの利用料、データの準備、社員の研修、運用と監視、ガバナンスの手間"],
          ]}
        />
        <p>
          たとえば、AI のサービスの利用料だけを費用として数えると、ROI が実際より大きく見えてしまいます。
          データを整える費用や、使い始めたあとの監視の費用も含めて考えます。
        </p>
      </ArticleSection>

      <ArticleSection id="leading" title="先行指標：成果が出る前の手がかり">
        <p>
          売上や費用の削減のような成果は、出るまでに時間がかかります。先行指標は、成果が出る前に、うまくいきそうかを示す指標です。
        </p>
        <Bullets
          items={["社員が AI のツールを使っている割合（利用率）", "AI の提案が採用された割合", "試行に参加した部門の数"]}
        />
        <p>
          反対に、売上や利益のように、結果があとから分かる指標は「遅行指標」と呼ばれます。
          「早い段階で成功の見込みを知りたい」という場面なら、先行指標を選ぶのが筋です。
        </p>
      </ArticleSection>

      <ArticleSection id="cost" title="コストの管理と道具">
        <p>
          試験ガイドは、AI サービスの料金の形（使った量・インスタンス・席の数）と、AWS Pricing Calculator・AWS Cost Explorer・AWS Marketplace を対象に挙げています。
        </p>
        <ArticleTable
          caption="コストの道具の使い分け"
          head={["道具", "いつ使うか", "できること"]}
          rows={[
            ["AWS Pricing Calculator", "使う前", "AWS のサービスの費用を見積もる。無料で使え、AWS を使ったことがなくても使える"],
            ["AWS Cost Explorer", "使ったあと", "費用と使用量を見て分析する。過去 13か月分までの費用を見られ、先 18か月の予測も出せる"],
            ["AWS Marketplace", "買うかを決めるとき", "作る・買う・組むの判断で、外部の製品を比べる"],
          ]}
        />
        <p>
          「これから始める取り組みの予算を立てたい」なら Pricing Calculator、「使っている費用が増えた理由を知りたい」なら Cost Explorer、
          のように、時期で使い分けると迷いません。
        </p>
        <p>
          Amazon Bedrock の料金のページには、使った分だけ払うオンデマンド、まとめて処理して料金を下げるバッチ、専用の処理能力を時間で借りるプロビジョンドスループットなどの選び方が載っています。
          試験で問われるのは金額ではなく、「使う量が少なく読みにくい段階では使った分だけ払う形、量が多く安定してきたら、まとめた形を考える」といった、段階に合った選び方の判断です。
        </p>
        <p>
          AI の利用が全社に広がると、「その費用をどの部門が負担するか」も問題になります。初めから厳しく部門に請求すると、試してみる動きが止まってしまうことがあります。
          取り組みの成熟度に合わせて、負担のしかたを変えていく考え方が大切です。
        </p>
      </ArticleSection>

      <ArticleSection id="summary" title="まとめ：価値の測り方の型">
        <Bullets
          items={[
            "KPI は「その業務の成果」を表すものにする（人数・予算・インフラの指標ではない）",
            "ベースラインは AI を入れる前に測る",
            "ROI は、効果も費用も、もれなく数える",
            "成果が出る前は、先行指標で見込みを確かめる",
            "見積もりは Pricing Calculator（使う前）、分析は Cost Explorer（使ったあと）",
          ]}
        />
        <p>
          ほかの分野の範囲は、記事「
          <Link href="/articles/aib-domains" className={LINK}>
            出題範囲：4つの分野と配点
          </Link>
          」で確かめられます。
        </p>
        <ArticleCta title="分野2を練習する" href="/sets/aib-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          AI 戦略とビジネス価値の場面の問題を、10問解けます。
        </ArticleCta>
      </ArticleSection>
    </ArticlePage>
  );
}
