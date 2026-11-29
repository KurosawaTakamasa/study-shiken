/*
  ================================================================
  /articles/aif-rag：RAG（検索拡張生成）のしくみと、ファインチューニング・継続的な事前トレーニングとの使い分け
  ================================================================
  分野3（基盤モデルの応用）のうち、試験ガイドのタスク 3.1（RAG・ベクトルデータベース・カスタマイズの方法の費用の違い）と
  3.3（事前トレーニング・ファインチューニング・継続的な事前トレーニング）に当たる内容を説明する記事（2026-11-29 開発者の依頼「AWS AI の記事を増やす」）。

  ■ 書いてよいことの決まり
    - AWS のサービスの機能・名前は、AWS の公式のページ（末尾の出典）を 2026-11-29 に開いて確かめたことだけを書く。
      名前は日本語のページの表記に合わせる（例：「Amazon Bedrock ナレッジベース」「継続的な事前トレーニング」）。
    - 問題プール（content/questions/）の問題文・正解・解説は写さない（記事はだれでも読めるので、解く前に正解が見えてしまうため。
      CLAUDE.md の「絶対に守るルール」1）。
  部品の使い方は src/components/article/ArticlePage.tsx。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import {
  ArticleCta,
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type FaqItem,
} from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-rag";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "RAG を使うと、モデルそのものは変わりますか？",
    answerText:
      "変わりません。RAG は、検索で見つけた情報をプロンプトに足してからモデルに渡すしくみで、モデルを学習し直しません。AWS の資料も、RAG はモデルを再トレーニングせずに、特定の分野に合わせた応答にできる方法だと説明しています。",
  },
  {
    question:
      "ファインチューニングと継続的な事前トレーニングは、何が違いますか？",
    answerText:
      "使うデータが違います。ファインチューニングはラベル付きのデータ（入力と、望ましい出力の組）で、特定のタスクの精度を上げます。継続的な事前トレーニングはラベルなしの大量のデータで、モデルに新しい分野の知識を教えます。",
  },
  {
    question:
      "Amazon Bedrock ナレッジベースを使うと、何を自分で用意しなくてよくなりますか？",
    answerText:
      "AWS の資料によると、ナレッジベースは RAG の手順のいくつかを自動にします。マネージドナレッジベースでは、データの取り込み・インデックスの作成・保存・検索のしくみを Amazon Bedrock が管理します。自分でベクトルストアなどを設定・管理したいときは、カスタマーマネージドナレッジベースを選べます。",
  },
];

/**
 * RAG の流れの図の1つの箱。
 * 表や箇条書きだけでは「順番に進む」ことが伝わりにくいので、箱を矢印でつないで縦に並べる。
 *
 * @param props.step 何番目の手順か
 * @param props.title 手順の名前
 * @param props.children 手順の説明
 */
function FlowStep({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-md border border-line bg-[#f3f6fb] p-3">
      <p className="font-bold text-navy">
        {step}. {title}
      </p>
      <p className="mt-1 text-sm">{children}</p>
    </div>
  );
}

/**
 * RAG の流れの図（箱を縦に並べ、あいだに下向きの矢印を置く）。
 * 矢印は飾りなので aria-hidden（読み上げソフトに読ませない）にし、順番は <ol>（番号つきの並び）で伝える。
 *
 * @param props.label 図の題（読み上げソフトにも伝える）
 * @param props.steps 手順の名前と説明の配列
 */
function Flow({
  label,
  steps,
}: {
  label: string;
  steps: { title: string; text: string }[];
}) {
  return (
    <figure>
      <figcaption className="mb-2 font-bold">{label}</figcaption>
      <ol>
        {steps.map((s, i) => (
          <li key={s.title}>
            {i > 0 && (
              <p aria-hidden="true" className="py-1 text-center text-navy">
                ↓
              </p>
            )}
            <FlowStep step={i + 1} title={s.title}>
              {s.text}
            </FlowStep>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.ragWhatIs,
        SRC.ragKnowledgeBase,
        SRC.ragKbHowItWorks,
        SRC.ragKbVectorStores,
        SRC.ragCustomModels,
        SRC.ragCustomModelsEn,
        SRC.ragSageMakerFineTuning,
        SRC.ragGenAiLens,
        SRC.ragGuideDomain3,
      ]}
      toc={[
        { id: "what", title: "RAG（検索拡張生成）とは" },
        { id: "flow", title: "RAG のしくみ：準備と実行の2つの段階" },
        { id: "embedding", title: "埋め込み（ベクトル）とは" },
        {
          id: "vector-db",
          title: "ベクトルデータベースに使える AWS のサービス",
        },
        { id: "knowledge-base", title: "Amazon Bedrock ナレッジベース" },
        {
          id: "compare",
          title: "ファインチューニング・継続的な事前トレーニングとの使い分け",
        },
        { id: "choose", title: "どれを選ぶかの考え方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        RAG（検索拡張生成）は、AWS 認定 AI
        プラクティショナー（AIF-C01）の分野3「基盤モデルの応用」で、試験ガイドにはっきり書かれているテーマです。
        この記事では、RAG のしくみを「埋め込み → ベクトルデータベース → 検索 →
        生成」の順に説明し、
        ファインチューニングや継続的な事前トレーニングとどう使い分けるかを、AWS
        の公式の資料をもとにまとめます。 分野3の全体は「
        <Link href="/articles/aif-domains" className={LINK}>
          出題範囲の5つの分野で問われること
        </Link>
        」をご覧ください。
      </p>

      <ArticleSection id="what" title="RAG（検索拡張生成）とは">
        <p>
          基盤モデルは幅広い一般的な知識を持っていますが、会社の中の文書や、学習のあとに出てきた新しい情報は知りません。
          RAG
          は、質問に関係のある情報をデータソースから探し、それをプロンプトに足してからモデルに答えさせる手法です。
          Amazon Bedrock のユーザーガイドは、RAG
          を「データソースからの情報を使用して、生成されるレスポンスの関連性と正解率を向上させる手法」と説明しています。
        </p>
        <p>試験ガイドのタスク 3.1 には、RAG について次の項目があります。</p>
        <Bullets
          items={[
            "検索拡張生成（RAG）を定義し、ビジネスでの活用方法（Amazon Bedrock ナレッジベースなど）を説明する",
            "ベクトルデータベースへの埋め込みの保存に役立つ AWS のサービスを特定する",
            "基盤モデルをカスタマイズするいろいろな方法（事前トレーニング、ファインチューニング、コンテキスト内学習、RAG、モデル蒸留など）の、費用の面での違いを説明する",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="flow" title="RAG のしくみ：準備と実行の2つの段階">
        <p>
          Amazon Bedrock ナレッジベースの説明では、RAG
          の流れを「データの前処理」と「実行時」の2つに分けています。
          先に文書を検索できる形にしておき、質問が来たときに検索して答えを作る、という順番です。
        </p>
        <Flow
          label="図1：準備の段階（文書を検索できる形にする）"
          steps={[
            {
              title: "文書をテキストにする",
              text: "構造化データストアに入っていない文書などのデータを、テキストに変換します。",
            },
            {
              title: "チャンクに分ける",
              text: "長いテキストを、扱いやすい大きさのかたまり（チャンク）に分けます。",
            },
            {
              title: "埋め込みに変える",
              text: "埋め込みモデルで、チャンクを数値の並び（ベクトル）に変えます。",
            },
            {
              title: "ベクトルインデックスに書き込む",
              text: "ベクトルを、元の文書との対応を残したまま、ベクトルデータベース（ベクトルストア）に保存します。",
            },
          ]}
        />
        <Flow
          label="図2：実行の段階（質問に答える）"
          steps={[
            {
              title: "質問を埋め込みに変える",
              text: "埋め込みモデルで、利用者の質問もベクトルに変えます。",
            },
            {
              title: "似ているチャンクを検索する",
              text: "質問のベクトルと文書のベクトルを比べ、意味の近いチャンクを探します。",
            },
            {
              title: "プロンプトに足す",
              text: "見つけたチャンクを、追加の情報（コンテキスト）として質問のプロンプトに加えます。",
            },
            {
              title: "モデルが答えを生成する",
              text: "追加の情報つきのプロンプトをモデルに送り、答えを作ります。",
            },
          ]}
        />
        <p>
          RAG
          の名前の「検索（Retrieval）」は図2の2つめ、「拡張（Augmented）」は3つめ、「生成（Generation）」は4つめに当たります。
          AWS の「RAG
          とは」のページは、文書が変わったときには、文書の埋め込みも更新して、検索する情報を新しく保つことにも触れています。
        </p>
      </ArticleSection>

      <ArticleSection id="embedding" title="埋め込み（ベクトル）とは">
        <p>
          埋め込み（ベクトル埋め込み）は、テキストのかたまりを表す数値の並びです。テキストを数値にすることで、
          「2つの文の意味がどれくらい近いか」を計算で比べられるようになります。RAG
          の検索は、言葉がぴったり同じかではなく、
          この意味の近さ（意味上の類似性）で、質問に関係のあるチャンクを探します。
        </p>
        <ArticleTable
          caption="テキストと埋め込みの例（Amazon Bedrock ユーザーガイドの例より）"
          head={["表し方", "値"]}
          rows={[
            [
              "テキスト",
              "「Amazon Bedrock は、主要な AI 企業や Amazon が提供する高パフォーマンスな基盤モデルを使用します。」",
            ],
            [
              "浮動小数点ベクトル",
              "[0.041..., 0.056..., -0.018..., -0.012..., -0.020..., ...]",
            ],
            ["バイナリベクトル", "[1,1,0,0,0, ...]"],
          ]}
        />
        <p>
          Amazon Bedrock
          で使えるほとんどの埋め込みモデルは、標準で浮動小数点のベクトルを使います。
          1つの次元を1ビットで表すバイナリベクトルは、保存の費用を抑えられますが、テキストを表す正確さは浮動小数点のベクトルに及びません。
        </p>
      </ArticleSection>

      <ArticleSection
        id="vector-db"
        title="ベクトルデータベースに使える AWS のサービス"
      >
        <p>
          埋め込みを保存し、意味の近いものを検索できるデータベースを、ベクトルデータベース（ベクトルストア）と呼びます。
          試験ガイドは、埋め込みの保存に役立つ AWS
          のサービスとして、次の4つを例に挙げています。
        </p>
        <ArticleTable
          caption="試験ガイドが例に挙げる、埋め込みの保存に役立つ AWS のサービス"
          head={["サービス", "どんなサービスか"]}
          rows={[
            [
              "Amazon OpenSearch Service",
              "Bedrock ナレッジベースのベクトルストアに使える（Amazon OpenSearch Serverless のベクトル検索コレクションや、マネージドクラスター）",
            ],
            [
              "Amazon Aurora",
              "Aurora PostgreSQL のデータベースを、Bedrock ナレッジベースのベクトルストアに使える",
            ],
            [
              "Amazon Neptune",
              "Neptune Analytics のグラフを、Bedrock ナレッジベースで使える（GraphRAG）",
            ],
            [
              "Amazon RDS for PostgreSQL",
              "PostgreSQL を使うデータベースのサービス（試験ガイドの例の1つ）",
            ],
          ]}
        />
        <p>
          Amazon Bedrock ナレッジベースでは、ほかに Amazon S3 Vectors
          や、Pinecone・Redis Enterprise Cloud・MongoDB Atlas などの AWS
          以外のサービスもベクトルストアに選べます。試験の対策としては、まず試験ガイドの4つを「ベクトルを保存できるサービス」として覚えておくのが近道です。
        </p>
      </ArticleSection>

      <ArticleSection id="knowledge-base" title="Amazon Bedrock ナレッジベース">
        <p>
          Amazon Bedrock ナレッジベースは、RAG を作るための Amazon Bedrock
          の機能です。図1・図2の手順のいくつかを自動にしてくれるので、
          検索のしくみを一から組み立てなくても、自分のデータを生成 AI
          のアプリにつなげられます。ユーザーガイドには、次のようなことができると書かれています。
        </p>
        <Bullets
          items={[
            "データソースから、質問に関係のある情報を返す",
            "取り出した情報を使って、質問に対する正確で関係の深い答えを生成する",
            "答えに引用（出典）を付け、元のデータソースで正しいかを確かめられるようにする",
            "検索結果の並び順を、再ランク付けのモデルで調整する",
          ]}
        />
        <ArticleTable
          caption="ナレッジベースの2つの種類（Amazon Bedrock ユーザーガイドより）"
          head={["種類", "特徴"]}
          rows={[
            [
              "マネージドナレッジベース",
              "データの取り込み・インデックスの作成・保存・検索のしくみを、Amazon Bedrock が管理する",
            ],
            [
              "カスタマーマネージドナレッジベース",
              "ベクトルストア（Amazon OpenSearch Serverless、Amazon Aurora、Amazon Neptune など）を含む RAG のしくみを、自分で設定・管理する",
            ],
          ]}
        />
        <p>
          ユーザーガイドは、ナレッジベースを使うと、自分のデータを使えるようにモデルを学習させ続ける必要がなくなるので、費用の面で効率がよいとも説明しています。
          この「モデルを学習し直さない」点が、次の章のファインチューニングとの大きな違いです。
        </p>
      </ArticleSection>

      <ArticleSection
        id="compare"
        title="ファインチューニング・継続的な事前トレーニングとの使い分け"
      >
        <p>
          基盤モデルを自分の用途に合わせる方法は、RAG
          だけではありません。試験ガイドのタスク 3.3
          では、事前トレーニング・ファインチューニング・
          継続的な事前トレーニング・蒸留などの、モデルの学習の方法も問われます。それぞれの違いを表にまとめます。
        </p>
        <ArticleTable
          caption="基盤モデルを用途に合わせる主な方法"
          head={["方法", "何をするか", "使うデータ", "モデルの学習"]}
          rows={[
            [
              "プロンプトエンジニアリング",
              "指示や例の書き方を工夫する",
              "プロンプトに書く指示と例",
              "しない",
            ],
            [
              "RAG",
              "検索で見つけた情報をプロンプトに足す",
              "社内の文書などのデータソース",
              "しない",
            ],
            [
              "ファインチューニング",
              "特定のタスクの精度を上げる",
              "ラベル付きのデータ（入力と、望ましい出力の組）",
              "する（モデルの重みが変わる）",
            ],
            [
              "継続的な事前トレーニング",
              "モデルに新しい分野の知識を教える",
              "ラベルなしの大量のデータ",
              "する",
            ],
            [
              "蒸留",
              "大きいモデル（教師）の知識を、小さく速いモデル（生徒）に移す",
              "用途に合わせたプロンプト",
              "する（生徒のモデルを学習する）",
            ],
            [
              "基盤モデルを一から作る",
              "独自の基盤モデルを作る",
              "膨大な量の独自のデータ",
              "する（ふつう、もっとも費用がかかる）",
            ],
          ]}
        />
        <p>
          AWS Well-Architected フレームワークの生成 AI
          レンズは、まず費用と手間のいちばん小さいプロンプトエンジニアリングから始め、
          足りなければ、より高度な方法へ段階的に進むことをすすめています。RAG
          は、モデルを学習し直さずに、特定の分野に合わせた応答にできる方法として紹介されています。
        </p>
      </ArticleSection>

      <ArticleSection id="choose" title="どれを選ぶかの考え方">
        <p>
          上の表と AWS
          の資料から、選ぶときの目安をまとめると次のようになります。
        </p>
        <ArticleTable
          caption="やりたいことと、向いている方法の目安"
          head={["やりたいこと", "向いている方法", "理由"]}
          rows={[
            [
              "社内の文書や新しい情報をもとに答えさせたい",
              "RAG",
              "データソースを更新すれば、モデルを学習し直さずに新しい情報を使える。答えに出典を付けられる",
            ],
            [
              "特定のタスクの精度を上げたい",
              "ファインチューニング",
              "ラベル付きの例から、入力に対してどんな出力を返すかを学ぶ",
            ],
            [
              "新しい分野の知識をモデルに身につけさせたい（ラベルなしのデータが大量にある）",
              "継続的な事前トレーニング",
              "ラベルなしの大量のデータで、新しい分野の知識を教える",
            ],
            [
              "今のモデルのまま、答え方を整えたい",
              "プロンプトエンジニアリング",
              "モデルを変えずに、いちばん手軽に試せる",
            ],
          ]}
        />
        <p>
          考え方のポイントは、「モデルを学習するかどうか」と「どんなデータを使うか」の2つです。
          RAG
          とプロンプトエンジニアリングはモデルを学習しないので、手軽で費用も抑えやすい方法です。
          学習する方法のうち、ラベル付きのデータを使うのがファインチューニング、ラベルなしのデータを使うのが継続的な事前トレーニングです。
        </p>
        <ArticleCta
          title="分野3の問題で確かめる"
          href="/sets/aif-p3-01"
          label="分野3の練習 第1回を解く（10問・登録なし）"
        >
          分野3「基盤モデルの応用」の練習です。第1回は登録しなくても解けます。全問に解説つき。ほかの分野の練習は
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          から選べます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
