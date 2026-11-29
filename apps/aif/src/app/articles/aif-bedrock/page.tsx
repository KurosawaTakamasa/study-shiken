/*
  ================================================================
  /articles/aif-bedrock：Amazon Bedrock の基本（2026-11-29 の「AWS AI の記事を増やす」）
  ================================================================
  Amazon Bedrock の基盤モデルの選び方・ナレッジベース・エージェント・ガードレール・料金の考え方を、
  AWS 認定 AI プラクティショナー（AIF-C01）の分野2・分野3 に合わせてまとめた記事。
  サービスの機能・名前は、2026-11-29 に AWS の公式のページ（Amazon Bedrock のユーザーガイドの日本語版、
  料金のページ、試験ガイド）で確かめたことだけを書き、末尾に出典を載せる。名前は日本語のユーザーガイドに合わせた。
  料金の具体的な金額はモデルや地域で違い、よく変わるので書かない（考え方だけを書く）。
  部品の使い方は src/components/article/ArticlePage.tsx。
  問題プールの正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-bedrock";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "Amazon Bedrock を使うには、自分でサーバーや GPU を用意する必要がありますか？",
    answerText:
      "必要ありません。Amazon Bedrock はフルマネージドサービスで、AWS が用意した基盤モデルを API で呼び出して使います。決まった量の処理を確保したいときは、プロビジョンドスループットを買うこともできます。",
  },
  {
    question: "社内の資料をもとに答えさせたいとき、ファインチューニングとナレッジベースのどちらを使いますか？",
    answerText:
      "資料を検索して答えに使う RAG なら、Amazon Bedrock ナレッジベースが使えます。ユーザーガイドは、ナレッジベースを使うと、社内のデータを使わせるためにモデルを学習させ続ける必要がなくなり、費用の面で効率がよいと説明しています。",
  },
  {
    question: "ガードレールは特定のモデルでしか使えませんか？",
    answerText:
      "ユーザーガイドは、ガードレールを基盤モデル全体に共通の安全・プライバシーの制御として説明しています。推論の API でガードレールを指定するほか、ApplyGuardrail API を使えば、基盤モデルを呼び出さずにガードレールだけを使うこともできます。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.bedrockUserGuide,
        SRC.bedrockWhatIsFm,
        SRC.bedrockKnowledgeBases,
        SRC.bedrockKnowledgeBasesHow,
        SRC.bedrockAgents,
        SRC.bedrockAgentCore,
        SRC.bedrockGuardrails,
        SRC.bedrockGuardrailsEnforcements,
        SRC.bedrockEvaluation,
        SRC.bedrockPromptCaching,
        SRC.bedrockCustomModels,
        SRC.bedrockPricing,
        SRC.bedrockProvisionedThroughput,
        SRC.bedrockBatchInference,
        SRC.bedrockGuideDomain2,
        SRC.bedrockGuideDomain3,
      ]}
      toc={[
        { id: "what", title: "Amazon Bedrock とは" },
        { id: "exam", title: "試験ガイドでの位置づけ" },
        { id: "choose", title: "基盤モデルの選び方" },
        { id: "kb", title: "ナレッジベース（RAG）" },
        { id: "agents", title: "エージェント" },
        { id: "guardrails", title: "ガードレール" },
        { id: "customize", title: "モデルのカスタマイズ" },
        { id: "pricing", title: "料金の考え方" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Amazon Bedrock は、AWS で生成 AI のアプリを作るときの中心になるサービスです。AWS 認定 AI プラクティショナー（AIF-C01）では、
        分野2（GenAI の基礎）と分野3（基盤モデルの応用）を中心に、試験ガイドの中で Bedrock やその機能の名前がくり返し出てきます。
        この記事では、基盤モデルの選び方、ナレッジベース、エージェント、ガードレール、料金の考え方を、AWS の公式の資料をもとにまとめます。
      </p>

      <ArticleSection id="what" title="Amazon Bedrock とは">
        <p>
          ユーザーガイドは、Amazon Bedrock を「主要な AI 企業の高性能な基盤モデルに、安全にアクセスできるフルマネージドサービス」と説明しています。
          基盤モデル（FM）とは、AWS の「基盤モデルとは」のページによると、幅広い大量のデータで学習された大きな機械学習モデルで、言語の理解、文章や画像の生成、自然な言葉での会話など、いろいろな作業に使えるもののことです。
        </p>
        <p>
          フルマネージドなので、モデルを動かすサーバーを自分で用意したり管理したりせず、API でモデルを呼び出すだけで使えます。
          ユーザーガイドによると、Amazon（Amazon Nova）のほか、Anthropic・DeepSeek・OpenAI・xAI などの会社の、100 以上の基盤モデルから選べます。
        </p>
        <ArticleTable
          caption="Amazon Bedrock のおもな機能（この記事で説明するもの）"
          head={["機能", "ひとことで言うと"]}
          rows={[
            ["基盤モデルの利用", "いろいろな会社の基盤モデルを、同じしくみ（API）で呼び出す"],
            ["ナレッジベース", "自分のデータを検索して、その内容をもとに答えさせる（RAG）"],
            ["エージェント", "基盤モデルが作業を小さな手順に分け、API を呼び出して作業を進める"],
            ["ガードレール", "有害な内容や個人情報などを見つけて、入力と出力をしぼる"],
            ["モデルの評価", "モデルやナレッジベースの性能を、自動の指標や人の評価で比べる"],
            ["モデルのカスタマイズ", "ファインチューニングや蒸留で、使い道に合わせてモデルを調整する"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="exam" title="試験ガイドでの位置づけ">
        <p>AIF-C01 の試験ガイドには、Bedrock にかかわる項目が次のように出てきます（日本語の試験ガイドの言葉をもとに要約）。</p>
        <Bullets
          items={[
            "分野2（2.3）：生成 AI のアプリを作る AWS のサービス（Amazon Bedrock・Amazon SageMaker AI・Amazon Bedrock AgentCore など）と、その利点",
            "分野2（2.3）：費用とのかね合い（トークンによる料金・プロビジョンドスループット・カスタムモデルなど）",
            "分野3（3.1）：基盤モデルの選び方、RAG と Amazon Bedrock ナレッジベース、AI エージェントの役割",
            "分野3（3.2）：Amazon Bedrock Prompt Management によるプロンプトのバージョン管理",
            "分野3（3.4）：Amazon Bedrock のモデル評価などで、基盤モデルの性能を評価する方法",
          ]}
        />
        <p>
          ガードレールは、分野3（3.2）のプロンプトエンジニアリングのよい進め方の1つとしても挙がっています。
          分野ごとの全体は「
          <Link href="/articles/aif-domains" className={LINK}>
            出題範囲の5つの分野で問われること
          </Link>
          」をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="choose" title="基盤モデルの選び方">
        <p>
          試験ガイド（3.1）は、基盤モデルを選ぶときの基準として、次のものを挙げています。どれか1つで決めるのではなく、使い道に合わせてかね合いを考えます。
        </p>
        <ArticleTable
          caption="基盤モデルを選ぶときの基準（試験ガイド 3.1 の例）"
          head={["基準", "考えること"]}
          rows={[
            ["コスト", "1回の呼び出しにかかる料金。料金はモデルによって違う"],
            ["モダリティ", "扱うデータの種類（文章・画像・音声・動画など）"],
            ["レイテンシー", "答えが返ってくるまでの速さ。チャットのように待たせられない用途で大事"],
            ["多言語", "日本語など、使いたい言語に対応しているか"],
            ["モデルのサイズ・複雑さ", "大きいモデルほど難しい作業に向くが、費用や速さとのかね合いがある"],
            ["カスタマイズ", "ファインチューニングなどで調整できるか"],
            ["入力・出力の長さ", "一度に渡せる文章の量と、返せる文章の量"],
            ["プロンプトキャッシュ", "長い資料などの同じ前置きをくり返し使うときに、キャッシュで答えの速さと入力トークンの費用を改善できるか（対応はモデルによって違う）"],
          ]}
        />
        <p>
          選んだモデルが本当に使い道に合っているかは、試して比べるのが確実です。Amazon Bedrock の評価では、計算した指標で比べる自動の評価、
          人のチームが評価する方法、別の大規模言語モデル（LLM）に答えを採点させる方法（判事モデル。LLM-as-a-judge）が使えます。
        </p>
      </ArticleSection>

      <ArticleSection id="kb" title="ナレッジベース（RAG）">
        <p>
          RAG（検索拡張生成）は、データソースから関係のある情報を探して、その情報を使って答えを作る手法です。
          Amazon Bedrock ナレッジベースは、この RAG のしくみの手間のかかる部分を自動にして、社内の資料などを生成 AI のアプリで使えるようにします。
        </p>
        <p className="font-bold">しくみ（ユーザーガイドの説明より）</p>
        <ArticleTable
          caption="ナレッジベースで RAG が動く流れ"
          head={["段階", "すること"]}
          rows={[
            ["1. 前処理", "資料をテキストにして、扱いやすい大きさのかたまり（チャンク）に分ける"],
            ["2. 埋め込み", "チャンクを埋め込み（ベクトル＝数の並び）に変えて、ベクトルインデックスに書き込む"],
            ["3. 検索", "利用者の質問もベクトルに変え、意味の近いチャンクを探す"],
            ["4. 生成", "見つけたチャンクをプロンプトに足してモデルに送り、答えを作る"],
          ]}
        />
        <Bullets
          items={[
            "答えに引用を付けて、もとの資料で正しさを確かめられるようにできる",
            "社内のデータを使わせるために、モデルを学習させ続ける必要がない（費用の面で効率がよい）",
            "ベクトルを保存するサービスの例（試験ガイド 3.1）：Amazon OpenSearch Service、Amazon Aurora、Amazon Neptune、Amazon RDS for PostgreSQL",
          ]}
        />
        <p>
          ナレッジベースには、取り込み・保存・検索のしくみを Bedrock が管理する「マネージドナレッジベース」と、
          ベクトルストアなどを自分で設定して管理する「カスタマーマネージドナレッジベース」の2種類があります。
        </p>
      </ArticleSection>

      <ArticleSection id="agents" title="エージェント">
        <p>
          AI エージェントは、基盤モデルを使って利用者の頼みを理解し、必要な作業を自分で進めるしくみです。
          ユーザーガイドは、Amazon Bedrock エージェントがする作業として、次のものを挙げています。
        </p>
        <Bullets
          items={[
            "利用者の頼みを理解し、必要な作業を小さな手順に分ける",
            "足りない情報を、自然な会話で利用者から聞き取る",
            "会社のシステムの API を呼び出して、作業を実行する（例：保険金の請求の処理、旅行の予約）",
            "ナレッジベースなどのデータソースを検索して、答えの正しさを高める",
          ]}
        />
        <p>
          なお、2026年11月29日に確かめた時点のユーザーガイドでは、これまでの Amazon Bedrock エージェント（いまの名前は Amazon Bedrock エージェント Classic）は
          新しく申し込めなくなっていて、エージェントを作る場所として Amazon Bedrock AgentCore が案内されています。
          AgentCore は、エージェントを安全に作って動かし、運用するための基盤で、試験ガイド（2.3）にもサービスの例として載っています。
        </p>
      </ArticleSection>

      <ArticleSection id="guardrails" title="ガードレール">
        <p>
          Amazon Bedrock ガードレールは、利用者の入力とモデルの答えを調べて、望ましくない内容を見つけてしぼるしくみです。
          責任ある AI（分野4）の話題とも深くかかわります。設定できるおもなフィルターは次のとおりです。
        </p>
        <ArticleTable
          caption="Amazon Bedrock ガードレールのおもなフィルター"
          head={["フィルター", "すること"]}
          rows={[
            ["コンテンツフィルター", "ヘイト・侮辱・性的・暴力・不正行為・プロンプト攻撃などの有害な内容を見つける。カテゴリごとに強さを決められる"],
            ["拒否されたトピック", "アプリで扱いたくない話題を決めて、その話題の質問や答えを止める"],
            ["単語フィルター", "決めた単語や言い回し（例：競合の会社の名前）を止める"],
            ["機密情報フィルター", "個人を特定できる情報（PII）などを止めるか、伏せ字にする。正規表現で決めた形も見つけられる"],
            ["コンテキストグラウンディングチェック", "答えが、検索した資料にもとづいていない（ハルシネーション）か、質問と関係ないかを見つける"],
            ["自動推論チェック", "答えが、決めた論理のルールに合っているかを確かめる"],
          ]}
        />
        <p>
          フィルターに引っかかったときに利用者へ返す文も決められます。ガードレールは、推論の API でガードレールの ID とバージョンを指定して使うほか、
          ApplyGuardrail API で、基盤モデルを呼び出さずに単体で使うこともできます。
        </p>
      </ArticleSection>

      <ArticleSection id="customize" title="モデルのカスタマイズ">
        <p>
          プロンプトの工夫や RAG で足りないときは、モデルそのものを調整する方法があります。ユーザーガイドが挙げる Amazon Bedrock のカスタマイズの方法は次のとおりです。
        </p>
        <ArticleTable
          caption="Amazon Bedrock のモデルのカスタマイズの方法"
          head={["方法", "しくみ"]}
          rows={[
            ["教師ありファインチューニング", "ラベル付きのデータ（入力と望ましい出力の組）でモデルを学習させ、特定の作業の性能を上げる"],
            ["強化ファインチューニング", "答えの質を採点する報酬関数を決め、その採点をもとにくり返し学習させる"],
            ["蒸留", "大きく賢いモデル（教師）の知識を、小さく速く安いモデル（生徒）に移す"],
          ]}
        />
        <p>
          試験ガイド（3.1）は、事前学習・ファインチューニング・コンテキスト内学習・RAG・モデル蒸留などの、費用の面でのかね合いを説明できることを求めています。
          モデルの重みを変える方法（ファインチューニングなど）は学習の費用がかかり、プロンプトや RAG はモデルを変えずに使える、という違いを押さえておきましょう。
        </p>
      </ArticleSection>

      <ArticleSection id="pricing" title="料金の考え方">
        <p>
          料金はモデル・使い方・地域によって違い、変わることもあるので、金額は Amazon Bedrock の料金のページで確かめてください。
          ここでは、試験で問われやすい「料金のしくみ」の違いをまとめます。
        </p>
        <ArticleTable
          caption="Amazon Bedrock の料金のしくみ（料金のページとユーザーガイドより）"
          head={["しくみ", "料金のかかり方", "向いている使い方"]}
          rows={[
            ["オンデマンド", "使った分だけ。文章のモデルでは、入力と出力のトークンの数で計算する（100万トークンあたりの料金）", "使う量が決まっていない、まず試したい"],
            ["バッチ推論", "たくさんのプロンプトをまとめて送り、答えを非同期で S3 に受け取る。対象のモデルはオンデマンドより 50% 低い料金", "すぐに答えがいらない大量の処理"],
            ["プロビジョンドスループット", "モデルユニット（MU）を買い、時間単位で払う。期間はコミットメントなし・1か月・6か月で、長いほど割引", "決まった量の処理をいつも確保したい。カスタムモデルを使う"],
          ]}
        />
        <Bullets
          items={[
            "カスタマイズしたモデルを使うには、プロビジョンドスループットを買う必要がある",
            "プロビジョンドスループットは、削除するまで請求が続く",
            "モデルの学習（カスタマイズ）は、処理したトークンの数（データのトークン数 × エポック数）と、モデルを保存する月ごとの料金がかかる",
            "ナレッジベースやガードレールにも、それぞれの使った量に応じた料金がある（ガードレールは処理した文字の量のテキスト単位で数える）",
            "料金のページには、Standard・Flex・Priority・Reserved などのサービス階層も案内されている",
          ]}
        />
        <p>
          トークンは、モデルが文章を扱うときの小さな単位です。オンデマンドでは長いプロンプトや長い答えほど料金が上がるので、
          「入力・出力の長さ」がモデルの選び方の基準にもなっています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>
          Bedrock の機能の名前と使いどころは、問題を解いて覚えるのが近道です。分野2の練習もあわせてどうぞ：
          <Link href="/sets/aif-p2-01" className={LINK}>
            分野2の練習 第1回を解く（10問・登録なし）
          </Link>
        </p>
        <ArticleCta title="分野3（基盤モデルの応用）を練習する" href="/sets/aif-p3-01" label="分野3の練習 第1回を解く（登録なし）">
          RAG・エージェント・プロンプトエンジニアリング・モデルの評価など、Bedrock とかかわりの深い分野です。10問で、全問に解説つき。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
