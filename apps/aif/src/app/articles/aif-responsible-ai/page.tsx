/*
  ================================================================
  /articles/aif-responsible-ai：責任ある AI と、それを助ける AWS のしくみ（2026-11-29 の「AWS AI の記事を増やす」）
  ================================================================
  AWS 認定 AI プラクティショナー（AIF-C01）の分野4「責任ある AI に関するガイドライン」に合わせて、
  公平性・バイアス・説明可能性・透明性・ハルシネーションの考え方と、それを助ける AWS のしくみ
  （Amazon Bedrock のガードレール、Amazon SageMaker Clarify、Amazon Augmented AI、Amazon SageMaker Model Cards、
  Amazon Bedrock のモデル評価、AWS AI サービスカード）をまとめた記事。

  サービスの機能・名前・試験の範囲は、2026-11-29 に AWS の公式のページ（日本語の試験ガイドの分野4、
  AWS の「責任ある AI」のページ、各サービスの日本語のユーザーガイド）で確かめたことだけを書き、末尾に出典を載せる。
  名前は日本語のページに合わせた。

  ■ 注意（2026-11-29 に確かめたこと）
    SageMaker Clarify と Amazon A2I は、ユーザーガイドの冒頭に「新規のお客様には公開されなくなった
    （既存のお客様は引き続き使える。新しい機能を足す予定はない）」と書かれている。記事にもそのことを書いた。
    また、この2つは試験ガイドの分野4の本文と「対象の AWS のサービス」の一覧には名前が出ていない
    （一覧には Amazon SageMaker AI が入っている）。試験ガイドの分野4が名前を挙げているのは、
    Amazon Bedrock のガードレール、Amazon SageMaker Model Cards、Amazon Bedrock のモデル評価の3つ。

  部品の使い方は src/components/article/ArticlePage.tsx。
  問題プールの正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-responsible-ai";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "ハルシネーションを見つけるのに使える AWS のしくみはありますか？",
    answerText:
      "Amazon Bedrock のガードレールに、コンテキストグラウンディングチェックと自動推論チェックがあります。コンテキストグラウンディングチェックは、RAG などで、答えが検索した資料に根拠のない内容になっていないか、質問と関係のない答えになっていないかを見つけるのに役立ちます。自動推論チェックは、決めておいた論理のルールに照らして、答えの正しさを確かめるのに役立ちます。",
  },
  {
    question: "Amazon SageMaker Clarify と Amazon A2I は今も使えますか？",
    answerText:
      "2026年11月29日に確かめたユーザーガイドには、どちらも新規のお客様には公開されなくなり、既存のお客様は引き続き使える、と書かれています。新しく始めるときは、AWS の最新の案内を確かめてください。",
  },
  {
    question: "モデルカードには何を書きますか？",
    answerText:
      "Amazon SageMaker Model Cards では、モデルの使用目的（使ってよい場面・すすめない場面）、リスク評価（unknown・low・medium・high）、学習の詳細と指標、評価の結果などを1か所にまとめます。PDF に書き出して関係者と共有できます。承認の状態を変えるとき以外に編集すると、新しい版が追加され、変更の記録が残ります。",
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
        SRC.responsibleAiGuideDomain4Ja,
        SRC.responsibleAiGuideDomain4En,
        SRC.responsibleAiInScopeServices,
        SRC.responsibleAiAws,
        SRC.responsibleAiGuardrails,
        SRC.responsibleAiClarify,
        SRC.responsibleAiClarifyExplainability,
        SRC.responsibleAiClarifyAvailability,
        SRC.responsibleAiA2i,
        SRC.responsibleAiModelCards,
        SRC.responsibleAiBedrockEvaluation,
        SRC.responsibleAiBedrockEvaluationTasks,
      ]}
      toc={[
        { id: "what", title: "責任ある AI とは" },
        { id: "exam", title: "試験ガイドの分野4で問われること" },
        { id: "risks", title: "バイアス・ハルシネーションなどのリスク" },
        { id: "explain", title: "透明性と説明可能性" },
        { id: "services", title: "責任ある AI を助ける AWS のしくみ" },
        { id: "map", title: "困りごとから、しくみを選ぶ" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        「責任ある AI」は、AWS 認定 AI プラクティショナー（AIF-C01）の分野4「責任ある AI に関するガイドライン」のテーマで、採点される問題の 14%
        を占めます。この記事では、公平性・バイアス・説明可能性・透明性・ハルシネーションといった考え方と、それを助ける AWS
        のしくみ（Amazon Bedrock のガードレール、Amazon SageMaker Clarify、Amazon Augmented AI、Amazon SageMaker Model Cards など）を、AWS
        の公式の資料をもとにまとめます。ほかの分野も含めた出題範囲は「
        <Link href="/articles/aif-domains" className={LINK}>
          出題範囲の5つの分野で問われること
        </Link>
        」をご覧ください。
      </p>

      <ArticleSection id="what" title="責任ある AI とは">
        <p>
          AI は便利な一方で、特定の人たちに不公平な結果を出したり、もっともらしい誤りを答えたり、個人の情報を漏らしたりするおそれがあります。
          責任ある AI は、こうしたことが起きないように、AI を作るときから使うときまで気を配る考え方です。AWS
          の「責任ある AI」のページは、次の8つの観点（ディメンション）を挙げています。
        </p>
        <ArticleTable
          caption="責任ある AI の8つの観点（AWS の「責任ある AI」のページより）"
          head={["観点", "AWS の説明"]}
          rows={[
            ["公平さ", "さまざまなステークホルダーのグループへの影響を考慮する"],
            ["説明可能性", "システムの出力を理解して評価する"],
            ["プライバシーとセキュリティ", "データとモデルを適切に取得・使用・保護する"],
            ["安全性", "有害なシステムの出力と誤用を防ぐ"],
            ["制御性", "AI システムの動作をモニタリングし、制御するしくみを備える"],
            ["正確性と堅牢性", "予期しない入力や敵対的な入力があっても、正しいシステムの出力を実現する"],
            ["ガバナンス", "プロバイダーやデプロイヤーを含む AI のサプライチェーンに、ベストプラクティスを組み込む"],
            ["透明性", "ステークホルダーが、AI システムとの関わりについて、十分な情報にもとづいた選択ができるようにする"],
          ]}
        />
        <p>
          ステークホルダーは、AI の結果に関わる人たち（使う人、結果の影響を受ける人、運営する会社など）のことです。
          「正しく動くか」だけでなく、「だれにどんな影響があるか」「理由を説明できるか」まで考えるのが、責任ある AI の特徴です。
        </p>
      </ArticleSection>

      <ArticleSection id="exam" title="試験ガイドの分野4で問われること">
        <p>分野4は、2つの課題（タスクステートメント）に分かれています。日本語の試験ガイドの見出しは次のとおりです。</p>
        <ArticleTable
          caption="分野4の課題と、試験ガイドに挙がっている主な内容"
          head={["課題", "主な内容（試験ガイドの例）"]}
          rows={[
            [
              "4.1 責任ある AI システムの開発について説明する",
              "責任ある AI の特徴（バイアス・公平性・包括性・堅牢性・安全性・信憑性）、Amazon Bedrock のガードレール、モデルを選ぶときの環境への配慮と持続可能性、生成 AI の法的リスク、データセットの特徴、バイアスと分散の影響、バイアス・信頼性・真実性を見つけて監視する道具（ラベルの品質の分析・人間による監査・サブグループ分析）",
            ],
            [
              "4.2 透明性の高い説明可能なモデルの重要性を認識する",
              "透明で説明できるモデルとそうでないモデルの違い、それを見分ける道具（Amazon SageMaker Model Cards・Amazon Bedrock のモデル評価・オープンソースのモデル・データ・ライセンス）、安全性と透明性のかね合い、説明可能な AI のための人間中心の設計",
            ],
          ]}
        />
        <p>
          試験ガイドが分野4で AWS のサービスとして名前を挙げているのは、Amazon Bedrock のガードレール、Amazon SageMaker Model Cards、Amazon Bedrock
          のモデル評価の3つです。この記事では、それに加えて、バイアスの検出に使える SageMaker Clarify と、人間によるレビューの Amazon A2I も紹介します。
        </p>
      </ArticleSection>

      <ArticleSection id="risks" title="バイアス・ハルシネーションなどのリスク">
        <p>試験ガイドは、生成 AI を使うときの法的なリスクとして、次のものを例に挙げています。</p>
        <Bullets
          items={[
            "知的財産権の侵害を申し立てられること（作ったものが、だれかの著作物に似てしまう など）",
            "偏ったモデルの出力（特定の人たちに不利な答えを出す）",
            "顧客の信頼を失うこと",
            "エンドユーザー（実際に使う人）へのリスク",
            "ハルシネーション",
          ]}
        />
        <p>
          <strong>ハルシネーション</strong>
          は、AI がもっともらしい誤りを答えることです。Amazon Bedrock のユーザーガイドは、ガードレールのコンテキストグラウンディングチェックの説明で、答えが元の資料に根拠がない（事実として正しくない、または資料にない情報を足している）状態を、ハルシネーションとして扱っています。
          生成 AI は文章を自然につなげるのが得意なので、間違った内容でも自信があるように見えるのが困るところです。
        </p>
        <p>
          <strong>バイアス</strong>（偏り）は、学習に使うデータやラベルの偏りなどから、モデルが特定のグループに不公平な結果を出すことです。
          試験ガイドは、データセットに求められる特徴として、包括性・多様性・キュレートされた（えり分けて整えた）データソース・バランスの取れたデータセットを挙げています。
          また、バイアスと分散の影響として、人口統計のグループ（年齢・性別など）への影響、不正確さ、過学習（オーバーフィット）、学習不足（アンダーフィット）を挙げています。
        </p>
        <ArticleTable
          caption="過学習と学習不足のちがい"
          head={["状態", "どんな状態か", "起きること"]}
          rows={[
            ["過学習（オーバーフィット）", "学習データに合わせすぎている", "学習データではよく当たるが、新しいデータでは当たらない"],
            ["学習不足（アンダーフィット）", "データの特徴をつかみきれていない", "学習データでも新しいデータでも当たらない"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="explain" title="透明性と説明可能性">
        <p>
          <strong>説明可能性</strong>は「モデルがなぜその答えを出したのか」を人が理解できること、<strong>透明性</strong>
          は、モデルの使いみち・限界・学習の方法などの情報を、関わる人が知ることができることです。たとえば、融資の申し込みを AI
          が断ったとき、その理由を担当者やお客さんに説明できなければ、判断を信頼してもらえません。SageMaker Clarify
          のユーザーガイドも、金融・人事・医療など、信頼性やコンプライアンスが大事な業界で説明可能性が特に重要だと書いています。
        </p>
        <p>
          試験ガイドは、安全性と透明性のかね合い（解釈のしやすさと性能をはかること）も課題に挙げています。一般に、しくみが単純なモデルは理由をたどりやすい一方で、複雑なモデルは性能が高くても理由が分かりにくくなりがちです。
          どちらを優先するかは、使う場面のリスクの大きさで決めます。
        </p>
        <p>また、説明可能な AI のための人間中心の設計の例として、試験ガイドは次の2つを挙げています。</p>
        <Bullets
          items={[
            "ユーザーのフィードバックのしくみ（使った人が「この答えはおかしい」と伝えられるようにする）",
            "AI の意思決定の透明性（AI がどう判断したかを、使う人に見せる）",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="services" title="責任ある AI を助ける AWS のしくみ">
        <ArticleTable
          caption="責任ある AI を助ける AWS のしくみ（各サービスのユーザーガイドより）"
          head={["しくみ", "何をするか"]}
          rows={[
            [
              "Amazon Bedrock のガードレール",
              "生成 AI の入力（プロンプト）と出力（答え）を調べ、望ましくない内容を見つけて止める。基盤モデルに共通して使える",
            ],
            [
              "Amazon SageMaker Clarify",
              "学習の前のデータや学習したモデルのバイアスを見つける。どの特徴量が予測に効いたか（Feature Attribution）を示して、予測の理由を説明する。本番のモデルのバイアスのドリフト（ずれ）も監視できる",
            ],
            [
              "Amazon Augmented AI（Amazon A2I）",
              "信頼性の低い予測や、ランダムに選んだ予測を、人間がレビューするしくみを作る。Amazon Rekognition・Amazon Textract・自分で作った ML モデルなどと組み合わせられる",
            ],
            [
              "Amazon SageMaker Model Cards",
              "モデルの使用目的・リスク評価・学習の詳細・評価の結果などを1か所に文書にまとめ、ガバナンスや監査に役立てる",
            ],
            [
              "Amazon Bedrock のモデル評価",
              "モデルの性能を、自動の評価（正解率・堅牢性・有害性などの指標）、人間のワーカーによる評価、別の LLM を判定役にする評価で確かめる",
            ],
            [
              "AWS AI サービスカード",
              "AWS の AI サービスとモデルの、想定する使い方と限界、責任ある AI の設計の選択などをまとめた資料（透明性を高めるためのもの）",
            ],
          ]}
        />
        <p className="font-bold">Amazon Bedrock のガードレールの保護（フィルター）</p>
        <ArticleTable
          caption="ガードレールの6つの保護（Amazon Bedrock のユーザーガイドより）"
          head={["保護", "何を防ぐか"]}
          rows={[
            ["コンテンツフィルター", "ヘイト・侮辱・性的・暴力・不正行為・プロンプト攻撃などの有害な内容。カテゴリごとに強さを決められる"],
            ["拒否されたトピック", "アプリで扱いたくない話題（例：銀行のアプリでの違法な投資のアドバイス）"],
            ["単語フィルター", "決めておいた単語やフレーズ（例：冒涜的なことば、競合の会社の名前）"],
            ["機密情報フィルター", "個人を特定できる情報（PII）などを、ブロックするか、マスク（伏せ字）にする。正規表現でパターンも決められる"],
            ["コンテキストグラウンディングチェック", "答えが検索した資料に根拠がない、または質問と関係がない状態（ハルシネーション）を見つける"],
            ["自動推論チェック", "決めておいた論理のルールに照らして、答えの正しさを確かめる"],
          ]}
        />
        <p>
          ガードレールは、推論の API を呼ぶときにガードレールの ID と版を指定して使うほか、ApplyGuardrail API
          を使えば、基盤モデルを呼ばずにガードレールだけを使うこともできます。
        </p>
        <p className="font-bold">SageMaker Clarify と Amazon A2I について（2026年11月29日に確かめたこと）</p>
        <p>
          どちらもユーザーガイドの冒頭に、新規のお客様には公開されなくなったこと（既存のお客様は引き続き使えて、新しい機能を足す予定はないこと）が書かれています。
          Clarify のユーザーガイドは、基盤モデル（LLM）の評価には Amazon Bedrock のモデル評価と Amazon Bedrock のガードレールを、代わりの方法として案内しています。
          ただし、表形式のデータを使う従来の ML のバイアスの検出や説明可能性の代わりにはならない、とも書いています。
        </p>
      </ArticleSection>

      <ArticleSection id="map" title="困りごとから、しくみを選ぶ">
        <p>試験では「この困りごとには、どのしくみを使うか」の形で考えると整理しやすくなります。</p>
        <ArticleTable
          caption="困りごとと、使えるしくみの対応"
          head={["困りごと", "使えるしくみ"]}
          rows={[
            ["チャットボットが有害な答えを返さないようにしたい", "ガードレールのコンテンツフィルター"],
            ["答えに個人の情報が入らないようにしたい", "ガードレールの機密情報フィルター"],
            ["RAG の答えが、資料にないことを言っていないか確かめたい", "ガードレールのコンテキストグラウンディングチェック"],
            ["学習データが特定のグループに偏っていないか調べたい", "SageMaker Clarify（学習の前のデータのバイアス）"],
            ["モデルがなぜその予測をしたのか説明したい", "SageMaker Clarify（Feature Attribution）"],
            ["自信の低い予測だけを人が確かめるようにしたい", "Amazon A2I（人間によるレビュー）"],
            ["モデルの使いみちとリスクを文書にして監査に備えたい", "Amazon SageMaker Model Cards"],
            ["いくつかの基盤モデルの有害性や堅牢性を比べたい", "Amazon Bedrock のモデル評価"],
          ]}
        />
        <p>
          しくみの名前を覚えるだけでなく、「入力と出力を止めるのか」「データやモデルを調べるのか」「人が確かめるのか」「文書にするのか」という役割の違いで整理しておくと、選択肢を見分けやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>
          責任ある AI の考え方と AWS のしくみの使い分けは、問題を解いて確かめるのが近道です。分野ごとの要点は「
          <Link href="/articles/aif-domains" className={LINK}>
            出題範囲の5つの分野で問われること
          </Link>
          」にもまとめています。
        </p>
        <ArticleCta title="分野4（責任ある AI）を練習する" href="/sets/aif-p4-01" label="分野4の練習 第1回を解く（登録なし）">
          バイアス・説明可能性・ガードレール・モデルカードなど、この記事のテーマを扱う分野です。10問で、全問に解説つき。
        </ArticleCta>
        <ArticleCta title="模擬試験でほかの分野とあわせて確かめる" href="/sets/aif-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。終わると分野別の正答率が出るので、分野4がどのくらいできているかも分かります。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
