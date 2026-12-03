/*
  ================================================================
  /articles/clf-shared-responsibility：責任共有モデル（AWS とお客様の分担と、サービスの種類による違い）
  ================================================================
  AWS 認定 クラウドプラクティショナー（CLF-C02）の分野2（タスク 2.1）の記事。2026-12-03 に書いた。
  責任の分け方は、2026-12-03 に AWS の公式のページ（責任共有モデルのページ、EC2・RDS・Lambda のユーザーガイドの
  セキュリティの章、RDS の「オンプレミス・EC2・RDS の管理の分担」の表）を開いて確かめたことだけを書き、
  末尾に出典を載せる（URL は src/lib/aws-sources.ts）。公式の文をそのまま写さず、自分の言葉でまとめる。
  問題プール（content/questions/）の問題の正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
  部品の使い方は src/components/article/ArticlePage.tsx。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "clf-shared-responsibility";

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "AWS を使えば、セキュリティはすべて AWS に任せられますか？",
    answerText:
      "任せられません。AWS が守るのは、サービスを動かすインフラ（ハードウェア・ソフトウェア・ネットワーク・施設）です。保存するデータ、だれに何を許すか（IAM の権限）、サービスの設定などは、どのサービスを使ってもお客様の責任です。",
  },
  {
    question: "OS のパッチを当てるのは、AWS とお客様のどちらですか？",
    answerText:
      "サービスによって変わります。Amazon EC2 では、インスタンスの中の OS（ゲスト OS）の更新とパッチはお客様の責任です。Amazon RDS では、OS とデータベースのソフトウェアのパッチを AWS が受け持ちます。",
  },
  {
    question: "「共有する責任」とは、どんなものですか？",
    answerText:
      "AWS とお客様の両方が、それぞれの範囲で行う責任です。AWS の責任共有モデルのページは、パッチの管理、構成の管理、セキュリティの意識向上とトレーニングを例に挙げています。たとえばトレーニングは、AWS は AWS の社員に、お客様はお客様の社員に行います。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.sharedResponsibility,
        SRC.ec2Security,
        SRC.rdsWelcome,
        SRC.rdsSecurity,
        SRC.lambdaSecurity,
        SRC.lambdaRuntimeUpdates,
        SRC.domain2,
      ]}
      toc={[
        { id: "what", title: "責任共有モデルとは" },
        { id: "exam", title: "試験ガイドでの位置づけ" },
        { id: "services", title: "サービスの種類で変わる範囲" },
        { id: "compare", title: "オンプレミス・EC2・RDS の比べ方" },
        { id: "shared", title: "AWS から引き継ぐもの・共有するもの" },
        { id: "points", title: "試験で問われやすい対比" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        責任共有モデルは、「クラウドのセキュリティを、AWS とお客様（AWS を使う側）がどう分けて受け持つか」を表す考え方です。
        AWS 認定 クラウドプラクティショナー（CLF-C02）では分野2「セキュリティとコンプライアンス」の最初のタスクにあり、
        「使うサービスによって分担が変わる」ことがよく問われます。この記事では、AWS の公式の資料をもとに、分担の基本と、
        Amazon EC2・Amazon RDS・AWS Lambda・Amazon S3 での違いをまとめます。
      </p>

      <ArticleSection id="what" title="責任共有モデルとは">
        <p>AWS は、分担を次の2つの言葉で説明しています。「の」と「の中」の1文字の違いが大事です。</p>
        <ArticleTable
          caption="責任共有モデルの2つの分担"
          head={["分担", "だれの責任か", "中身"]}
          rows={[
            [
              "クラウド「の」セキュリティ（Security of the Cloud）",
              "AWS",
              "AWS のすべてのサービスを動かすインフラ（ハードウェア・ソフトウェア・ネットワーク・施設）を守ること",
            ],
            [
              "クラウド「の中」のセキュリティ（Security in the Cloud）",
              "お客様",
              "お客様のデータ、IAM の権限、使うサービスに必要な設定など。中身は、選んだサービスによって決まる",
            ],
          ]}
        />
        <p>
          たとえば、データセンターの建物の警備や、サーバーの機械そのものの管理は AWS の責任です。一方で、ある会社が S3 に保存したファイルを
          だれでも読める設定にしてしまったら、それはお客様の側の設定の問題です。どのサービスを使っても、
          <strong>データと、アクセスの権限はお客様の責任</strong>として残ります。
        </p>
      </ArticleSection>

      <ArticleSection id="exam" title="試験ガイドでの位置づけ">
        <p>CLF-C02 の試験ガイドのタスク 2.1「AWS の責任共有モデルを理解する」では、次のことができる必要があるとされています（要約）。</p>
        <Bullets
          items={[
            "責任共有モデルの部品（AWS の責任・お客様の責任・共有の責任）が分かる",
            "AWS の責任と、お客様の責任を説明できる",
            "AWS とお客様が共有する責任を説明できる",
            "使うサービス（Amazon RDS・AWS Lambda・Amazon EC2 など）によって、AWS とお客様の責任がどう変わるかを説明できる",
          ]}
        />
        <p>
          分野2の全体は「
          <Link href="/articles/clf-domains" className={LINK}>
            CLF-C02 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="services" title="サービスの種類で変わる範囲">
        <p>
          お客様の責任の範囲は、「AWS がどこまで管理してくれるサービスか」で変わります。自分で管理する部分が多いサービスほど、お客様の責任は広くなります。
          AWS の責任共有モデルのページは、EC2 のようなサービスと、S3 のように AWS が多くを受け持つサービス（抽象化されたサービス）を例に説明しています。
        </p>
        <ArticleTable
          caption="サービスの種類と、お客様の責任の例（各サービスの公式の資料から）"
          head={["サービス", "AWS が受け持つこと", "お客様が受け持つこと"]}
          rows={[
            [
              "Amazon EC2（仮想サーバー。IaaS の例）",
              "ハードウェア、サーバーの保守、電源・ネットワーク・冷却など、インフラの層",
              "ゲスト OS とその上のソフトウェア（更新とセキュリティパッチを含む）、VPC やセキュリティグループでのネットワークのアクセスの制御、インスタンスに接続する認証情報、インスタンスに付ける IAM ロールと権限",
            ],
            [
              "Amazon RDS（マネージドのデータベース）",
              "上の層に加えて、OS のインストールとパッチ、データベースのソフトウェアのインストールとパッチ、バックアップ、高可用性、スケーリング",
              "アプリケーションの最適化（SQL の調整など）、IAM での権限、セキュリティグループでの接続元の制限、暗号化の設定、データベースにログインできる人の管理",
            ],
            [
              "AWS Lambda（サーバーレス）",
              "インフラに加えて、AWS が用意するランタイム（言語の実行環境）の更新。既定では、セキュリティの更新を自動で当てる",
              "関数のコード、関数に与える権限、デプロイパッケージに入れた部品（ライブラリ）の管理。コンテナイメージで動かす関数は、新しいベースイメージで作り直すのもお客様",
            ],
            [
              "Amazon S3（抽象化されたサービスの例）",
              "インフラの層、OS、プラットフォームの運用",
              "保存するデータ、暗号化の設定、アクセスの権限",
            ],
          ]}
        />
        <p>
          EC2 は、仮想サーバーを借りて中身を自分で管理するサービスなので、OS から上はお客様が受け持ちます。RDS は、データベースの運用の多くを AWS が受け持つ
          マネージドサービスです。Lambda や S3 では、お客様はサーバーや OS を意識せずに使えますが、それでもコードやデータ、権限の管理はお客様に残ります。
        </p>
      </ArticleSection>

      <ArticleSection id="compare" title="オンプレミス・EC2・RDS の比べ方">
        <p>
          Amazon RDS のユーザーガイドには、データベースを「自社のサーバー（オンプレミス）」「EC2 の上」「RDS」で動かすときに、
          だれが何を管理するかを比べた表があります。その内容を日本語にまとめると、次のとおりです。
        </p>
        <ArticleTable
          caption="データベースの管理の分担（Amazon RDS ユーザーガイドの表をもとに作成）"
          head={["管理する作業", "オンプレミス", "Amazon EC2", "Amazon RDS"]}
          rows={[
            ["アプリケーションの最適化", "お客様", "お客様", "お客様"],
            ["スケーリング", "お客様", "お客様", "AWS"],
            ["高可用性", "お客様", "お客様", "AWS"],
            ["データベースのバックアップ", "お客様", "お客様", "AWS"],
            ["データベースのソフトウェアのパッチ・インストール", "お客様", "お客様", "AWS"],
            ["OS のパッチ・インストール", "お客様", "お客様", "AWS"],
            ["サーバーの保守、ハードウェアの入れ替え", "お客様", "AWS", "AWS"],
            ["電源・ネットワーク・冷却", "お客様", "AWS", "AWS"],
          ]}
        />
        <p>
          表を下から見ると、オンプレミス → EC2 → RDS の順に、AWS の受け持つ範囲が上に広がっていくのが分かります。
          ただし、いちばん上の「アプリケーションの最適化」は、どれを選んでもお客様の責任です。
        </p>
      </ArticleSection>

      <ArticleSection id="shared" title="AWS から引き継ぐもの・共有するもの">
        <p>責任共有モデルのページは、IT の統制（決まりや手順）を、次の3つに分けて説明しています。</p>
        <ArticleTable
          caption="統制の3つの分け方（責任共有モデルのページから）"
          head={["分け方", "意味", "例"]}
          rows={[
            ["AWS から引き継ぐ統制", "AWS が行っているものを、お客様がそのまま引き継ぐ", "物理的な統制、環境の統制（建物・設備など）"],
            [
              "共有する統制",
              "インフラの層は AWS が、お客様の範囲はお客様が、それぞれ行う",
              "パッチの管理、構成の管理、セキュリティの意識向上とトレーニング",
            ],
            [
              "お客様に固有の統制",
              "使うアプリケーションによって、お客様だけが受け持つ",
              "データを決まったセキュリティの環境の中だけで扱う（ゾーンのセキュリティ）",
            ],
          ]}
        />
        <p>
          「共有する統制」の例は、どちらか一方の責任ではない点に気をつけます。たとえばパッチの管理では、AWS はインフラの欠陥を直し、お客様はゲスト OS と
          アプリケーションにパッチを当てます。構成の管理も、AWS はインフラの機器を、お客様は自分の OS・データベース・アプリケーションを設定します。
        </p>
      </ArticleSection>

      <ArticleSection id="points" title="試験で問われやすい対比">
        <p>ここまでの内容から、区別できるようにしておきたい組み合わせをまとめます。</p>
        <Bullets
          items={[
            <>
              <strong>「の」と「の中」</strong>：クラウド「の」セキュリティは AWS、クラウド「の中」のセキュリティはお客様。
            </>,
            <>
              <strong>サービスによって変わるもの</strong>：OS やデータベースのソフトウェアのパッチは、EC2 ならお客様、RDS なら AWS。
            </>,
            <>
              <strong>どのサービスでも変わらないもの</strong>：データセンターや機械などの物理的な部分は AWS、データとアクセスの権限はお客様。
            </>,
            <>
              <strong>両方が受け持つもの</strong>：パッチの管理・構成の管理・トレーニングは「共有する統制」。それぞれが自分の範囲で行う。
            </>,
            <>
              <strong>マネージドでも残るもの</strong>：RDS でも、セキュリティグループ・IAM・暗号化の設定・アプリケーションの最適化はお客様が決める。
            </>,
          ]}
        />
        <p>
          問題文に「ある会社が EC2 で〜」「ある会社が RDS で〜」のようにサービスの名前が出てきたら、まず「そのサービスで AWS がどこまで管理するか」を
          思い出すと、選択肢を絞りやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>責任共有モデルは、分野2の練習と模擬試験で、ほかのセキュリティのサービスの問題とあわせて出てきます。</p>
        <ArticleCta title="分野2を練習する" href="/sets/clf-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          「セキュリティとコンプライアンス」から{SPEC.practice.total}問を、時間の制限なしで解けます。全問に解説つきです。
        </ArticleCta>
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
