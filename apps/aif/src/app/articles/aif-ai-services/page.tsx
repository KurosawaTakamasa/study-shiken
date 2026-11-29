/*
  ================================================================
  /articles/aif-ai-services：目的別の AI サービスの使い分け（2026-11-29 の SEO の対策 C）
  ================================================================
  Amazon Comprehend・Rekognition・Textract・Transcribe・Translate・Polly・Lex・Personalize（と Kendra）が
  「何を受け取って、何を返すサービスか」を表にまとめ、まぎらわしい組み合わせの見分け方を説明する記事。
  試験ガイドの分野1（タスクステートメント 1.2）に、これらのマネージド AI/ML サービスの機能を説明することが入っている。

  サービスの説明は、どれも 2026-11-29 に各サービスの日本語のデベロッパーガイドの「〜とは」のページで確かめたことだけを書く。
  名前の書き方（「安全でないコンテンツの検出」「カスタム分類」など）も、日本語のページに合わせる。
  Amazon Kendra は、確認した日の試験ガイドの「対象の AWS サービス」に載っておらず、新しい利用者への提供も止まっているので、
  その事実だけを短く書く（名前を見かけたときに迷わないように）。
  問題プールの正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-ai-services";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "これらのサービスを使うのに、機械学習の専門知識は必要ですか？",
    answerText:
      "Amazon Rekognition・Amazon Textract・Amazon Lex などのデベロッパーガイドには、機械学習や深層学習の専門知識がなくても使えると書かれています。多くは学習済みのモデルを API で呼び出して使うサービスです（Amazon Personalize のように、自分のデータで学習させて使うものもあります）。試験ガイドでも、これらのサービスの機能を説明できることが求められています。",
  },
  {
    question: "Amazon Kendra は勉強しなくてよいのですか？",
    answerText:
      "2026年11月29日に確かめた試験ガイドの「対象の AWS サービス」には、Amazon Kendra は載っていません。また、Amazon Kendra は 2026年7月30日から新しい利用者には提供されておらず、同じような機能は Amazon Bedrock ナレッジベースが案内されています。受験の前に、最新の試験ガイドを確かめてください。",
  },
  {
    question: "自分のデータに合わせて、モデルを調整できますか？",
    answerText:
      "できるものがあります。たとえば Amazon Comprehend にはカスタム分類とカスタムエンティティ認識が、Amazon Rekognition にはカスタムラベルがあります。決まった種類の結果を返すだけでなく、自分の分類に合わせて学習させることもできます。",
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
        SRC.aifAiServicesDomain1,
        SRC.aifAiServicesDomain3,
        SRC.aifAiServicesInScope,
        SRC.aifAiServicesComprehend,
        SRC.aifAiServicesRekognition,
        SRC.aifAiServicesTextract,
        SRC.aifAiServicesTranscribe,
        SRC.aifAiServicesTranslate,
        SRC.aifAiServicesPolly,
        SRC.aifAiServicesLex,
        SRC.aifAiServicesPersonalize,
        SRC.aifAiServicesKendra,
        SRC.aifAiServicesKendraChange,
      ]}
      toc={[
        { id: "why", title: "試験でのあつかい" },
        { id: "map", title: "入力と出力で見る早見表" },
        { id: "text", title: "文章を扱うサービス" },
        { id: "image", title: "画像・文書を扱うサービス" },
        { id: "voice", title: "音声と会話を扱うサービス" },
        { id: "personalize", title: "おすすめを出すサービス" },
        { id: "confusing", title: "まぎらわしい組み合わせ" },
        { id: "combine", title: "組み合わせて使う例" },
        { id: "kendra", title: "Amazon Kendra について" },
        { id: "practice", title: "分野1の練習で確かめる" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS には、機械学習の専門知識がなくても API で呼び出して使える AI サービスがいくつもあります。名前からは役割が想像しにくいので、
        AWS 認定 AI プラクティショナー（AIF-C01）の勉強では「どれが何をするサービスか」でつまずきやすいところです。
        この記事では、各サービスを「何を受け取って、何を返すか」で整理し、まぎらわしい組み合わせの見分け方をまとめます。
        説明は、各サービスの公式のデベロッパーガイドで確かめたことだけを書いています。
      </p>

      <ArticleSection id="why" title="試験でのあつかい">
        <p>
          試験ガイドの分野1（AI と ML の基礎）の「タスクステートメント 1.2：AI の実用的なユースケースを特定する」には、
          AWS のマネージド AI/ML サービス（Amazon SageMaker AI、Amazon Transcribe、Amazon Translate、Amazon Comprehend、Amazon Lex、Amazon Polly
          など）の機能を説明することが入っています。同じタスクには、コンピュータビジョン・NLP（自然言語処理）・音声認識・レコメンデーションシステムなど、
          AI の実際の使い道を見分けることも入っています。
        </p>
        <p>
          また、試験ガイドの「対象の AWS サービス」の機械学習のカテゴリには、この記事で取り上げる Amazon Comprehend・Amazon Lex・Amazon Personalize・
          Amazon Polly・Amazon Rekognition・Amazon Textract・Amazon Transcribe・Amazon Translate が載っています。分野全体の中身は「
          <Link href="/articles/aif-domains" className={LINK}>
            出題範囲の5つの分野で問われること
          </Link>
          」をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="map" title="入力と出力で見る早見表">
        <p>
          サービスを覚えるときは、「何を入れると、何が返ってくるか」の1行で覚えるのが近道です。問題文に「音声を文字にしたい」「画像に何が写っているか知りたい」
          のような目的が書かれていたら、まず入力と出力の形を考えると、候補が絞れます。
        </p>
        <ArticleTable
          caption="目的別の AI サービスの早見表（各サービスのデベロッパーガイドより）"
          head={["サービス", "入力", "出力・できること", "分野"]}
          rows={[
            ["Amazon Comprehend", "文章（テキスト）", "エンティティ・キーフレーズ・言語・感情・個人を特定できる情報（PII）などのインサイト", "自然言語処理"],
            ["Amazon Translate", "文章（テキスト）", "別の言語に翻訳した文章", "機械翻訳"],
            ["Amazon Rekognition", "画像・動画", "物体・シーン・顔・テキスト・安全でないコンテンツなどの検出と分析", "コンピュータビジョン"],
            ["Amazon Textract", "文書の画像・PDF", "印刷や手書きのテキスト、フォーム・テーブル（表）のデータの抽出", "文書の分析"],
            ["Amazon Transcribe", "音声", "文字に起こしたテキスト（自動音声認識）", "音声認識"],
            ["Amazon Polly", "文章（テキスト）", "人の声に近い音声（テキスト読み上げ）", "音声合成"],
            ["Amazon Lex", "利用者の音声・テキスト", "会話のやり取り（チャットボットなどの会話型インターフェース）", "会話"],
            ["Amazon Personalize", "利用者と商品などのやり取りのデータ", "利用者ごとのおすすめ（レコメンデーション）", "レコメンデーション"],
          ]}
        />
        <p>
          Amazon Transcribe と Amazon Polly は、入力と出力が逆の関係です。Transcribe は「音声 → 文字」、Polly は「文字 → 音声」と、矢印の向きで覚えておくと取り違えません。
        </p>
      </ArticleSection>

      <ArticleSection id="text" title="文章を扱うサービス">
        <p className="font-bold">Amazon Comprehend（文章の中身を読み取る）</p>
        <p>
          Amazon Comprehend は、自然言語処理（NLP ＝ 人が書いた言葉をコンピュータで扱う技術）を使って、文章の中身からインサイト（気づき）を取り出すサービスです。
          学習済みのモデルで、次のようなことを分析できます。
        </p>
        <Bullets
          items={[
            "エンティティ：人物・場所・物などへの言及（名前）",
            "キーフレーズ：文章に出てくる大事な語句",
            "個人を特定できる情報（PII）：住所・銀行口座番号・電話番号など",
            "言語：文章の主な言語",
            "感情：肯定的・中立・否定的・混在のどれか（ターゲットを絞った感情では、文章の中の物ごとの感情も分かる）",
            "構文：各単語の品詞",
          ]}
        />
        <p>
          自分のデータでモデルを作る「カスタム分類」（文書を自分で決めたカテゴリに分ける）と「カスタムエンティティ認識」（自分の業務の用語を見つける）、
          大量の文書を似た話題ごとにまとめる「トピックモデリング」もあります。「お客様のコメントが好意的か不満か知りたい」のように、
          文章の意味を読み取りたい場面で選ぶサービスです。
        </p>

        <p className="font-bold">Amazon Translate（文章を翻訳する）</p>
        <p>
          Amazon Translate は、機械学習の技術を使ったテキスト翻訳のサービスです。社内の文書の翻訳や、メール・ゲーム内のチャット・カスタマーサービスでのやり取りの翻訳など、
          複数の言語で使えるアプリを作るのに使います。扱うのは「文章」なので、音声を翻訳したいときは、ほかのサービスと組み合わせます（下の「組み合わせて使う例」）。
        </p>
      </ArticleSection>

      <ArticleSection id="image" title="画像・文書を扱うサービス">
        <p className="font-bold">Amazon Rekognition（画像と動画を分析する）</p>
        <p>
          Amazon Rekognition は、画像と動画を分析するサービスです（コンピュータビジョン ＝ コンピュータに画像の中身を理解させる技術）。デベロッパーガイドには、主に次の機能が挙げられています。
        </p>
        <Bullets
          items={[
            "物体・シーン・概念の検出（画像や動画に何が写っているか）",
            "顔分析（顔を検出・分析・比較する。本人確認や人数のカウントなどに使う）と、顔のライブネスチェック（カメラの前に本人がいるかを確かめる）",
            "安全でないコンテンツの検出（露骨な描写・暴力的な表現などを見つけて、投稿を確かめる作業に使う）",
            "テキスト検出（画像の中の標識やバナーなどの文字）",
            "有名人の認識、個人用保護具の検出、動画の中の人物の動線の検出",
            "カスタムラベル（自社のロゴや製品など、自分で決めた物を見つけるモデルを作る）",
          ]}
        />

        <p className="font-bold">Amazon Textract（文書からデータを取り出す）</p>
        <p>
          Amazon Textract は、文書の画像や PDF から、印刷や手書きのテキストを検出し、フォーム（「氏名：〇〇」のような項目と値の組）やテーブル（表）のデータを取り出すサービスです。
          知りたい情報を質問の形で指定して取り出す「クエリ」、請求書と領収書を処理する AnalyzeExpense、身分証明書を処理する AnalyzeID（米国政府が発行した運転免許証やパスポートなどが対象）などもあります。
          紙の申込書や請求書の内容を、システムに入力できる形にしたい場面で選ぶサービスです。
        </p>
      </ArticleSection>

      <ArticleSection id="voice" title="音声と会話を扱うサービス">
        <p className="font-bold">Amazon Transcribe（音声を文字にする）</p>
        <p>
          Amazon Transcribe は、機械学習のモデルで音声をテキストに変える自動音声認識のサービスです。リアルタイムで文字に起こす「ストリーミング」と、
          Amazon S3 に置いた音声ファイルをまとめて文字に起こす「バッチ」があります。話している人ごとに音声を分けたり、顧客のプライバシーを守るためにコンテンツをフィルタリングしたり、
          特定の用途に合わせて言語をカスタマイズして精度を上げたりすることもできます。
        </p>

        <p className="font-bold">Amazon Polly（文字を音声にする）</p>
        <p>
          Amazon Polly は、テキストを人の声に近い音声に変えるサービスです（テキスト読み上げ ＝ TTS）。複数の言語と多くの声があり、音声の種類には生成・ロングフォーム・ニューラル・標準があります。
          ニュースを読み上げるアプリ、e ラーニング、視力の弱い方向けのアクセシビリティのアプリなどが、使い道として挙げられています。
        </p>

        <p className="font-bold">Amazon Lex（会話のやり取りを作る）</p>
        <p>
          Amazon Lex は、音声とテキストを使った会話型インターフェース（チャットボットなど）を作るサービスです。自動音声認識（ASR）と自然言語理解（NLU ＝ 言葉の意図を理解する技術）の機能を持ち、
          利用者の入力から意図を読み取って、会話の流れを管理します。カスタマーサポート、予約の受け付け、社内の IT ヘルプデスクなどが使い道として挙げられています。
        </p>
        <p>
          Lex は1つのサービスの中で「聞き取って、意図を理解して、受け答えする」ところまでを担います。「問い合わせに自動で答えるボットを作りたい」なら Lex、
          「録音した音声を文字にしたいだけ」なら Transcribe、と目的で分けて考えます。
        </p>
      </ArticleSection>

      <ArticleSection id="personalize" title="おすすめを出すサービス">
        <p>
          Amazon Personalize は、データを使って利用者ごとのおすすめ（レコメンデーション）を作る、フルマネージドの機械学習サービスです。
          ほとんどの使い方で、利用者がカタログの商品をクリックしたなどの記録（「アイテムインタラクションデータ」）をもとにおすすめを作ります。
        </p>
        <Bullets
          items={[
            "動画配信のアプリの「おすすめ」「人気」の動画",
            "通販のアプリの「よく一緒に購入されています」などの商品のおすすめ",
            "メールの登録者ごとの、おすすめ商品を載せたメール（まとめて作るバッチのおすすめ）",
            "商品に興味を持ちそうな利用者のグループ（ユーザーセグメント）を作って、広告の相手を絞る",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="confusing" title="まぎらわしい組み合わせ">
        <p>試験の選択肢では、役割の近いサービスが並ぶことがあります。次の表で、違いを1行で確かめておきましょう。</p>
        <ArticleTable
          caption="まぎらわしいサービスの見分け方"
          head={["組み合わせ", "見分けるところ"]}
          rows={[
            ["Transcribe と Polly", "Transcribe は音声 → テキスト。Polly はテキスト → 音声。向きが逆"],
            ["Comprehend と Translate", "Comprehend は文章の意味（感情・エンティティなど）を読み取る。Translate は文章を別の言語にする"],
            [
              "Rekognition と Textract",
              "どちらも文字を見つけられる。Rekognition は画像や動画の中の文字（標識など）や物・顔の分析。Textract は文書のフォームや表の構造ごとデータを取り出す",
            ],
            ["Lex と Transcribe", "Lex は意図を理解して会話を進めるボットを作る。Transcribe は音声を文字に起こすだけ"],
            ["Comprehend と Personalize", "Comprehend は文章を分析する。Personalize は利用者の行動のデータからおすすめを作る"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="combine" title="組み合わせて使う例">
        <p>
          これらのサービスは、つなげて使うこともできます。Amazon Translate のデベロッパーガイドには、ほかのサービスと組み合わせる例として次のものが挙げられています。
        </p>
        <Bullets
          items={[
            "Amazon Transcribe と組み合わせて、字幕やライブキャプションをさまざまな言語で作る",
            "Amazon Polly を使って、翻訳した文章を読み上げる",
            "Amazon Comprehend を使って、さまざまな言語の文章からエンティティ・感情・キーフレーズを取り出す",
          ]}
        />
        <p>
          たとえば「外国語の動画に日本語の字幕を付けて、読み上げもしたい」なら、Transcribe（音声 → 文字）→ Translate（翻訳）→ Polly（文字 → 音声）の順につなげます。
          同じように、Amazon Textract で文書から取り出したテキストは、自然言語処理のアプリの入力にも使えると、Textract のデベロッパーガイドに書かれています。
          1つのサービスで足りないときは、「入力と出力の形をつなぐ」と考えると組み合わせが見えてきます。
        </p>
      </ArticleSection>

      <ArticleSection id="kendra" title="Amazon Kendra について">
        <p>
          Amazon Kendra は、自然言語処理と深層学習のモデルを使った、インテリジェント検索のサービスです。キーワードが一致するかだけでなく、質問の意味や文脈を理解して、
          関係の深い文書や回答を返します。名前を見かけることがあるので、試験ガイドでの位置づけを確かめておきます。
        </p>
        <p>
          ただし、2026年11月29日に確かめた試験ガイドの「対象の AWS サービス」には、Amazon Kendra は載っていません。また、Amazon Kendra のデベロッパーガイドによると、
          Amazon Kendra は 2026年6月30日にメンテナンスモード（新しい機能を足さない状態）になり、2026年7月30日から新しい利用者には提供されていません。
          同じような機能には、Amazon Bedrock ナレッジベースが案内されています。検索拡張生成（RAG）と Amazon Bedrock ナレッジベースは、試験ガイドの分野3（基盤モデルの応用）のタスクステートメント 3.1 に入っています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="分野1の練習で確かめる">
        <p>
          AI サービスの使い分けは、分野1（AI と ML の基礎）に入ります。このサイトの分野別の練習では、分野ごとに10問ずつ解けて、全問に解説がついています。
          表で覚えたことを、実際の問題で確かめてみてください。
        </p>
        <ArticleCta title="分野1の練習で使い分けを確かめる" href="/sets/aif-p1-01" label="分野1の練習 第1回を解く（10問・登録なし）">
          AI と ML の基礎の分野の練習です。第1回は登録しなくても解けます。全問に解説つき。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
