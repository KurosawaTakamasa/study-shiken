/*
  ================================================================
  /articles/aif-model-metrics：モデルの評価指標のまとめ（2026-11-29 の「AWS AI の記事を増やす」）
  ================================================================
  分類の指標（正解率・適合率・再現率・F1・AUC）、回帰の指標（MAE・MSE・RMSE・R2）、
  生成 AI の指標（ROUGE・BLEU・BERTScore）と、人による評価・LLM-as-a-judge をまとめた記事。

  ■ 事実の出どころ（すべて 2026-11-29 に AWS の公式のページを開いて確かめた）
    - 試験の範囲：日本語の試験ガイドの分野1（タスク 1.3）と分野3（タスク 3.4）
    - 分類・回帰の指標の意味と式：Amazon SageMaker Autopilot の「メトリクスと検証」のページ
    - 要約の ROUGE-N・BERTScore、質問回答の F1、人による評価のやり方：SageMaker Clarify（FMEval）のページ
    - Amazon Bedrock の評価の3つのやり方と、自動評価で使う指標（要約の BERTScore の計算のしかたを含む）：Bedrock のユーザーガイド
    - LLM-as-a-judge の「ジェネレーターモデル」と「評価者モデル」：Bedrock のユーザーガイドの LLM-as-a-judge のページ
    - BLEU：AWS の機械学習ブログ（Amazon Translate の記事）
  ページの言葉は試験ガイドに合わせる（例：Precision は「適合率」。SageMaker の日本語のページは「精度」と訳しているが、
  試験ガイドは「適合率」なので、受験する人が迷わないほうを使う）。
  数の例（製品の検査の200個）は、このサイトで作ったもの。問題プールの問題・正解・解説は写さない（CLAUDE.md のルール1）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-model-metrics";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "正解率が高ければ、よいモデルと言えますか？",
    answerText:
      "そうとは限りません。陽性（見つけたいもの）がとても少ないデータでは、全部を「陰性」と答えるだけで正解率が高くなります。見逃しを減らしたいなら再現率、誤検知を減らしたいなら適合率も合わせて見ます。",
  },
  {
    question: "ROUGE・BLEU・BERTScore を使うには、何が必要ですか？",
    answerText:
      "どれも、モデルの出力を「お手本の答え（参照の文。グラウンドトゥルースとも呼ぶ）」と比べる指標です。そのため、評価に使うプロンプトごとに、お手本の答えを用意しておく必要があります。",
  },
  {
    question: "数値の指標があるのに、人による評価が必要なのはなぜですか？",
    answerText:
      "流暢さ・一貫性・関連性のような品質は、人が読んで判断したい場面があるためです。Amazon Bedrock では、社内の従業員や業界の専門家を含むチーム（ヒューマンワーカー）が評価する評価ジョブを作れます。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.guideJa,
        SRC.modelMetricsGuideDomain1Ja,
        SRC.modelMetricsGuideDomain3Ja,
        SRC.modelMetricsAutopilotJa,
        SRC.modelMetricsClarifyJa,
        SRC.modelMetricsBedrockEvalJa,
        SRC.modelMetricsBedrockReportJa,
        SRC.modelMetricsBedrockJudgeJa,
        SRC.modelMetricsBleuBlog,
      ]}
      toc={[
        { id: "scope", title: "試験で問われる範囲" },
        { id: "confusion", title: "分類の基本：混同行列" },
        { id: "classification", title: "分類の指標（正解率・適合率・再現率・F1・AUC）" },
        { id: "regression", title: "回帰の指標（MAE・MSE・RMSE・R2）" },
        { id: "genai", title: "生成 AI の指標（ROUGE・BLEU・BERTScore）" },
        { id: "human", title: "人による評価と LLM-as-a-judge" },
        { id: "choose", title: "指標の選び方のまとめ" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AI のモデルが「どれくらいよいか」は、目的に合った指標（メトリクス）で測ります。AWS 認定 AI プラクティショナー（AIF-C01）では、
        分類の正解率や F1 スコアのような機械学習の指標と、ROUGE・BLEU・BERTScore のような生成 AI の指標の両方が出題範囲に入っています。
        この記事では、それぞれの意味と使い分けを、AWS の公式の資料をもとにまとめます。
      </p>

      <ArticleSection id="scope" title="試験で問われる範囲">
        <p>日本語の試験ガイドでは、評価の指標は2つの分野に出てきます。</p>
        <ArticleTable
          caption="評価の指標が出てくる試験ガイドの課題"
          head={["分野と課題", "試験ガイドに書かれている指標や方法"]}
          rows={[
            [
              "分野1 タスク 1.3（AI/ML 開発ライフサイクル）",
              "モデルパフォーマンスメトリクス（正解率、適合率、再現率、F1 スコアなど）と、ビジネスメトリクス（ユーザーあたりのコスト、開発コスト、顧客からのフィードバック、投資収益率（ROI）など）",
            ],
            [
              "分野3 タスク 3.4（FM のパフォーマンスの評価）",
              "評価の手法（ヒューマンインザループによる評価、ベンチマークデータセット、Amazon Bedrock のモデル評価など）と、メトリクス（ROUGE、BLEU、BERTScore、LLM-as-a-judge など）",
            ],
          ]}
        />
        <p>
          つまり「従来の機械学習のモデルを測る指標」と「基盤モデル（FM）・生成 AI を測る指標」の両方を押さえる必要があります。
          分野の全体は「
          <Link href="/articles/aif-domains" className={LINK}>
            出題範囲の5つの分野で問われること
          </Link>
          」をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="confusion" title="分類の基本：混同行列">
        <p>
          分類の指標は、予測と実際の答えの組み合わせを4つに分けた表（混同行列）から計算します。「陽性」は見つけたいもの（例：不良品）、
          「陰性」はそれ以外です。
        </p>
        <ArticleTable
          caption="混同行列（予測と実際の組み合わせ）"
          head={["", "実際は陽性", "実際は陰性"]}
          rows={[
            ["予測は陽性", "真陽性（TP）：正しく見つけた", "偽陽性（FP）：誤って陽性とした（誤検知）"],
            ["予測は陰性", "偽陰性（FN）：見逃した", "真陰性（TN）：正しく陰性とした"],
          ]}
        />
        <p>
          たとえば、工場で製品200個を検査し、実際の不良品が20個あったとします。モデルが14個を「不良品」と判定し、そのうち10個が本当に不良品だったとします
          （このサイトで作った例です）。このとき TP＝10、FP＝4、FN＝10、TN＝176 になります。次の章で、この数を使って各指標を計算します。
        </p>
      </ArticleSection>

      <ArticleSection id="classification" title="分類の指標（正解率・適合率・再現率・F1・AUC）">
        <ArticleTable
          caption="分類の主な指標（式と意味は SageMaker Autopilot のページより。値はすべて 0〜1）"
          head={["指標", "計算のしかた", "何がわかるか", "上の例の値"]}
          rows={[
            ["正解率（Accuracy）", "正しく分類した数 ÷ 全体の数", "全体のうち、どれだけ当たったか", "(10+176)÷200＝0.93"],
            ["適合率（Precision）", "TP ÷ (TP+FP)", "陽性と予測したもののうち、本当に陽性だった割合。誤検知の少なさ", "10÷14＝約 0.71"],
            ["再現率（Recall）", "TP ÷ (TP+FN)", "実際の陽性のうち、見つけられた割合。見逃しの少なさ", "10÷20＝0.50"],
            ["F1 スコア", "2×適合率×再現率 ÷ (適合率+再現率)", "適合率と再現率の調和平均。両方のバランス", "約 0.59"],
            ["AUC", "ROC 曲線の下の面積", "すべてのしきい値をまとめた性能。0.5 はでたらめに分類するのと同じ", "（確率の出力が必要）"],
          ]}
        />
        <p className="font-bold">押さえておきたい点</p>
        <Bullets
          items={[
            "上の例では正解率は 0.93 と高いのに、不良品の半分を見逃しています。陽性と陰性の数が大きく違う（不均衡な）データでは、正解率だけで判断しないようにします。",
            "適合率が大事なのは、誤検知（偽陽性）の損が大きい場面です。再現率が大事なのは、見逃し（偽陰性）の損が大きい場面です（例：病気の検査で陽性の人を見逃したくない）。",
            "全部を陽性と予測すれば再現率は 1 になってしまうため、再現率だけを見るのも不十分です。両方を1つにまとめたのが F1 スコアです。",
            "AUC は、確率を返すモデルの二項分類（2つに分ける分類）で使います。確率をしきい値と比べて陽性・陰性を決めるので、しきい値を動かしたときの真陽性率（再現率）と偽陽性率の曲線（ROC 曲線）を描き、その下の面積を測ります。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="regression" title="回帰の指標（MAE・MSE・RMSE・R2）">
        <p>売上や価格のような「数値」を予測する回帰では、予測値と実際の値のずれ（誤差）で測ります。</p>
        <ArticleTable
          caption="回帰の主な指標（SageMaker Autopilot のページより）"
          head={["指標", "意味", "よいときの値"]}
          rows={[
            ["MAE（平均絶対誤差）", "誤差の絶対値の平均。予測が平均でどれだけずれているか", "小さいほどよい（0 以上）"],
            ["MSE（平均二乗誤差）", "誤差を2乗した値の平均", "小さいほどよい（常に正）"],
            ["RMSE（二乗平均平方根誤差）", "MSE の平方根。大きな誤差や外れ値があると大きくなる", "小さいほどよい（0 以上）"],
            ["R2（決定係数）", "モデルが実際の値のばらつきをどれだけ説明できるか", "1 に近いほどよい。0 に近いとほとんど説明できていない"],
          ]}
        />
        <p>
          RMSE は値の大きさ（規模）によって変わるため、大きさの違うデータセットどうしの比べ合いには使わないよう、AWS のページで注意されています。
        </p>
      </ArticleSection>

      <ArticleSection id="genai" title="生成 AI の指標（ROUGE・BLEU・BERTScore）">
        <p>
          生成 AI の出力は文章なので「当たり・はずれ」では測れません。そこで、お手本の文（参照の文）とどれくらい似ているかを数値にします。
        </p>
        <ArticleTable
          caption="生成 AI の出力を測る主な指標"
          head={["指標", "正式な名前", "しくみ", "主な使いどころ"]}
          rows={[
            [
              "ROUGE",
              "Recall-Oriented Understudy for Gisting Evaluation",
              "お手本とモデルの出力のあいだで、N-gram（連続する N 個の単語）がどれだけ重なるかを数える（ROUGE-N）",
              "要約",
            ],
            [
              "BLEU",
              "Bilingual Evaluation Understudy",
              "機械翻訳の出力と、人が訳したお手本の訳の似ている度合いを測る。ふつう 0〜1 の値で、高いほどよい",
              "翻訳",
            ],
            [
              "BERTScore",
              "（同じ）",
              "BERT モデルの事前トレーニング済みの埋め込み（文脈を表す数値のベクトル）を使い、モデルの出力とお手本の文の単語どうしを、コサイン類似度（ベクトルの向きの近さ）で照らし合わせる",
              "要約",
            ],
          ]}
        />
        <Bullets
          items={[
            "ROUGE は N-gram（単語の並び）の重なりを数え、BERTScore は埋め込み（ベクトル）どうしの近さで比べます。この違いを押さえておくと区別しやすくなります。",
            "Amazon Bedrock の自動のモデル評価では、テキスト要約の正解率を BERTScore で、質問回答の正解率を F1 スコアで、テキスト分類の正解率を正解率で計算します。",
            "Amazon SageMaker Clarify（FMEval）では、要約の正確さを ROUGE-N・Meteor・BERTScore で評価できます。",
            "AWS のブログでも、BLEU は品質の「目安」であり、機械翻訳の品質を正確に測るには専門家による確認が必要だと書かれています。",
          ]}
        />
        <ArticleCta title="分野1の指標を問題で確かめる" href="/sets/aif-p1-01" label="分野1の練習 第1回を解く（10問・登録なし）">
          正解率・適合率・再現率の使い分けなど、AI と ML の基礎を10問で確かめられます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="human" title="人による評価と LLM-as-a-judge">
        <p>Amazon Bedrock の評価には、次のような評価ジョブがあります。</p>
        <ArticleTable
          caption="Amazon Bedrock のモデル評価のやり方（Bedrock のユーザーガイドより）"
          head={["やり方", "しくみ", "向いていること"]}
          rows={[
            [
              "プログラムによる評価",
              "組み込みのデータセットか、自分のプロンプトのデータセットで、正解率・堅牢性・有害性などの指標を自動で計算する",
              "モデルのタスクの力をすばやく比べる",
            ],
            [
              "ヒューマンワーカーによる評価",
              "社内の従業員や業界の専門家のチームが、モデルの応答を評価する",
              "評価のプロセスに、人の意見を取り入れたいとき",
            ],
            [
              "判事モデル（LLM-as-a-judge）による評価",
              "2番目の LLM（評価者モデル）が、評価したいモデル（ジェネレーターモデル）の応答に点数を付け、理由も説明する",
              "モデルの応答を、別の LLM ですばやく評価する",
            ],
          ]}
        />
        <p>
          人による評価の付け方には、2つの応答を比べて選ぶ方法（選択ボタン・順位付け・5段階のリッカート尺度での比較）と、1つの応答を評価する方法
          （親指を上げる/下げる・5段階のリッカート尺度）があります（SageMaker Clarify のページより）。
          Bedrock のユーザーガイドでも、ヒューマンワーカーによる評価は「モデル評価のプロセスに人間の意見を取り入れる」ものと説明されています。
        </p>
      </ArticleSection>

      <ArticleSection id="choose" title="指標の選び方のまとめ">
        <ArticleTable
          caption="目的ごとの指標の選び方"
          head={["目的・タスク", "まず見る指標"]}
          rows={[
            ["分類で、全体の当たりやすさを知りたい", "正解率（不均衡なデータでは適合率・再現率も）"],
            ["分類で、誤検知を減らしたい", "適合率"],
            ["分類で、見逃しを減らしたい", "再現率"],
            ["分類で、適合率と再現率のバランスを見たい", "F1 スコア"],
            ["確率を返す二項分類を、しきい値に関係なく比べたい", "AUC"],
            ["数値の予測（回帰）", "MAE・MSE・RMSE・R2"],
            ["要約", "ROUGE・BERTScore"],
            ["翻訳", "BLEU"],
            ["流暢さ・一貫性・関連性など、人の判断を取り入れたい品質", "人による評価、LLM-as-a-judge"],
          ]}
        />
        <p>
          また試験ガイドは、モデルの性能の指標とは別に、ビジネスの指標も挙げています。分野1ではユーザーあたりのコスト・開発コスト・顧客からのフィードバック・
          投資収益率（ROI）など、分野3ではタスク完了率・ユーザー満足度・インタラクションあたりのコストなどです。モデルの数値とあわせて、ビジネスの目標を満たしているかも確かめる、という考え方です。
        </p>
        <ArticleCta title="分野3の評価の考え方を問題で確かめる" href="/sets/aif-p3-01" label="分野3の練習 第1回を解く（10問・登録なし）">
          基盤モデルの応用（プロンプト・RAG・ファインチューニング・評価）を10問で練習できます。
        </ArticleCta>
        <ArticleCta title="本番と同じ形で力を確かめる" href="/sets/aif-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。終わると分野別の正答率が出るので、苦手な分野がわかります。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
