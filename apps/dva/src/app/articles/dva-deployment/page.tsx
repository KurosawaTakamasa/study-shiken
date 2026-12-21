/*
  ================================================================
  /articles/dva-deployment：DVA のデプロイの方式（CodeDeploy のインプレースとブルー/グリーン、Lambda のカナリアと線形、Elastic Beanstalk）（2026-12-21 の DVA-5）
  ================================================================
  分野3（テストとデプロイ）のテーマ別の記事です。
  DVA-C03 の試験ガイドの「スキル 3.3.4: AWS CodeDeploy を使用してアプリケーションの改訂をターゲット環境にデプロイする」と
  「スキル 3.3.6: アプリケーションリリースのデプロイ戦略（ブルー/グリーン、Canary、ローリングなど）を実装する」に当たることを、要点だけまとめます。
  CodeCommit は新しい利用の受付が終わっているので、この記事では扱いません。

  ■ 出典の扱い
    CodeDeploy のデプロイの種類（インプレースは EC2/オンプレミスだけ・ブルー/グリーンは EC2 だけ）、EC2/オンプレミスのデプロイ設定（既定は OneAtATime）、
    Lambda のデプロイ設定の名前（Canary 10% の 5・10・15・30分、Linear 10% の 1・2・3・10分ごと、AllAtOnce）、AppSpec のフック、ロールバック、
    AWS SAM の段階的なデプロイ、Elastic Beanstalk のデプロイのポリシーと比べる表・ブルー/グリーン（CNAME の入れかえ）は、
    2026-12-21 に CodeDeploy ユーザーガイド・AWS SAM 開発者ガイド・Elastic Beanstalk 開発者ガイド（英語版）を開いて確かめたことだけを書いています
    （出典は src/lib/aws-sources-services.ts の codedeploy〜・samGradual・eb〜。確かめた中身は、そのファイルの先頭のコメント）。
    Elastic Beanstalk の各ポリシーのデプロイにかかる時間は、比べる表に数字がなかったので書きません。

  ■ 問題プールとの関係
    問題プール（content/）の問題・正解・解説は使いません（記事はだれでも読めるので、解く前に正解が見えてしまうため）。
    記事の中の例（インスタンスの台数など）は、AWS のドキュメントの例か、この記事のために作ったものです。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "dva-deployment";
export const metadata = articleMetadata(SLUG);

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "Lambda 関数のデプロイで、インプレースは使えますか？",
    answerText:
      "使えません。CodeDeploy のインプレースのデプロイは、EC2/オンプレミスのコンピューティングプラットフォームだけで使えます。Lambda と Amazon ECS では、ブルー/グリーンとして、カナリア・線形・一度に全部のどれかでトラフィックを新しい版へ移します。",
  },
  {
    question: "カナリアと線形は、何が違いますか？",
    answerText:
      "カナリアは2回に分けて移します。たとえば LambdaCanary10Percent5Minutes は、まず 10% を移し、5分後に残りの 90% を移します。線形は同じ割合ずつ、同じ間隔で移します。たとえば LambdaLinear10PercentEvery1Minute は、1分ごとに 10% ずつ移して、最後に全部を移し終えます。",
  },
  {
    question: "CodeDeploy のロールバックでは、前のデプロイに戻るのですか？",
    answerText:
      "前の正常なリビジョン（アプリの版）を、新しいデプロイとして入れ直します。そのため、ロールバックには新しいデプロイ ID が付きます。デプロイが失敗したときや、指定した監視のしきい値（CloudWatch のアラームなど）に達したときに、自動でロールバックするように設定できます。",
  },
  {
    question: "Elastic Beanstalk で、新しい版を一部の利用者だけに試したいときは？",
    answerText:
      "デプロイのポリシーの「トラフィック分割」が使えます。新しいインスタンスを別に用意し、入ってくるトラフィックのうち指定した割合だけを、決めた時間のあいだ新しい版へ送ります。問題がなければ全部を移し、だめなら古いインスタンスに戻します。Application Load Balancer を使う環境で使えます。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.codedeployOverview,
        SRC.codedeployConfigs,
        SRC.codedeployLambda,
        SRC.codedeployHooks,
        SRC.codedeployRollback,
        SRC.samGradual,
        SRC.ebDeploy,
        SRC.ebPolicies,
        SRC.ebBlueGreen,
        SRC.domain3,
      ]}
      toc={[
        { id: "platforms", title: "CodeDeploy のデプロイ先と2つの種類" },
        { id: "ec2", title: "EC2 へのデプロイ：インプレースとブルー/グリーン" },
        { id: "lambda", title: "Lambda へのデプロイ：カナリア・線形・一度に全部" },
        { id: "rollback", title: "テストとロールバック" },
        { id: "beanstalk", title: "Elastic Beanstalk のデプロイのポリシー" },
        { id: "signals", title: "問題文の合図の言葉" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        新しい版のアプリを本番に出すとき、「止めてもよいか」「失敗したらすぐ戻せるか」「一部の利用者で先に試したいか」によって、選ぶ方式が変わります。
        AWS 認定 デベロッパー アソシエイト（DVA-C03）では、AWS CodeDeploy・AWS Lambda・AWS Elastic Beanstalk のデプロイの方式を、要件に合わせて選ぶ問題が出ます。
        この記事では、AWS の各サービスのドキュメントをもとに、方式の違いを表でまとめます。
      </p>
      <p>
        試験ガイドでは、分野3（テストとデプロイ）の「AWS CodeDeploy を使用してアプリケーションの改訂をターゲット環境にデプロイする」
        「アプリケーションリリースのデプロイ戦略（ブルー/グリーン、Canary、ローリングなど）を実装する」に当たります。
        4つの分野の全体は「
        <Link href="/articles/dva-domains" className={LINK}>
          DVA-C03 の出題範囲
        </Link>
        」にまとめています。
      </p>

      <ArticleSection id="platforms" title="CodeDeploy のデプロイ先と2つの種類">
        <p>
          AWS CodeDeploy は、アプリの新しい版（リビジョン）を、決めた先へ自動でデプロイするサービスです。デプロイ先（コンピューティングプラットフォーム）は、
          <strong>EC2/オンプレミス・Lambda・Amazon ECS</strong> の3つです。デプロイの種類には、インプレースとブルー/グリーンの2つがあります。
        </p>
        <ArticleTable
          caption="CodeDeploy のデプロイの種類と、使えるデプロイ先（AWS CodeDeploy ユーザーガイドから）"
          head={["デプロイ先", "インプレース", "ブルー/グリーン"]}
          rows={[
            ["EC2/オンプレミス", "使える", "EC2 のインスタンスだけで使える（オンプレミスのサーバーでは使えない）"],
            ["Lambda", "使えない", "使える（カナリア・線形・一度に全部で、トラフィックを移す）"],
            ["Amazon ECS", "使えない", "使える（新しいタスクセットへ、カナリア・線形・一度に全部で移す）"],
          ]}
        />
        <p>
          <strong>インプレース</strong>は、今動いているサーバーの上で、アプリを止めて新しい版に入れかえる方式です。<strong>ブルー/グリーン</strong>は、
          新しい版を別の場所（グリーン）に用意してから、今の場所（ブルー）からトラフィックを移す方式です。
        </p>
      </ArticleSection>

      <ArticleSection id="ec2" title="EC2 へのデプロイ：インプレースとブルー/グリーン">
        <ArticleTable
          caption="EC2/オンプレミスでのインプレースとブルー/グリーン（AWS CodeDeploy ユーザーガイドから）"
          head={["比べる点", "インプレース", "ブルー/グリーン"]}
          rows={[
            ["新しい版を入れる先", "今のインスタンス（アプリを止め、新しい版を入れて起動し、確かめる）", "置き換え用に用意した新しいインスタンス"],
            ["トラフィックの扱い", "ロードバランサーを使えば、デプロイ中のインスタンスを外し、終わったら戻せる", "新しいインスタンスをロードバランサーに登録して、トラフィックを移す。移す前にテストの時間を取れる"],
            ["元のインスタンス", "そのまま新しい版になる", "ロードバランサーから外す。終了させるか、残すかを選べる"],
          ]}
        />
        <p>
          インプレースで「一度に何台ずつ入れかえるか」は、<strong>デプロイ設定</strong>で決めます。指定しないときは CodeDeployDefault.OneAtATime が使われます。
          AWS のユーザーガイドは、9台のインスタンスの例で、次のように説明しています。
        </p>
        <ArticleTable
          caption="EC2/オンプレミスの、あらかじめ用意されたデプロイ設定（インプレース。9台の例）"
          head={["デプロイ設定", "一度に入れかえる台数", "全体が成功になる条件"]}
          rows={[
            ["CodeDeployDefault.OneAtATime（既定）", "1台ずつ", "最初の8台がすべて成功（最後の1台だけの失敗なら成功のまま）"],
            ["CodeDeployDefault.HalfAtATime", "最大4台ずつ（半分。端数は切り捨て）", "5台以上で成功"],
            ["CodeDeployDefault.AllAtOnce", "9台全部を一度に", "1台でも成功すれば成功"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="lambda" title="Lambda へのデプロイ：カナリア・線形・一度に全部">
        <p>
          Lambda では、CodeDeploy が、関数の今のバージョンから新しいバージョンへ、トラフィックを移します（関数のバージョンとエイリアスのしくみは「
          <Link href="/articles/dva-lambda" className={LINK}>
            DVA の Lambda の要点
          </Link>
          」にまとめています）。移し方は3つです。
        </p>
        <ArticleTable
          caption="Lambda のトラフィックの移し方（AWS CodeDeploy ユーザーガイド・AWS SAM 開発者ガイドから）"
          head={["移し方", "動き", "あらかじめ用意された設定の例"]}
          rows={[
            ["カナリア", "2回に分けて移す。最初に一部を移し、決めた時間のあとに残りを全部移す", "LambdaCanary10Percent5Minutes（10% を移し、5分後に残りの 90%）。ほかに 10分・15分・30分"],
            ["線形", "同じ割合ずつ、同じ間隔で移す", "LambdaLinear10PercentEvery1Minute（1分ごとに 10% ずつ）。ほかに 2分・3分・10分ごと"],
            ["一度に全部", "すべてのトラフィックを一度に移す", "LambdaAllAtOnce"],
          ]}
        />
        <p>
          あらかじめ用意された設定のほかに、カナリアや線形の設定を自分で作ることもできます。なお、Amazon ECS へのデプロイにも、同じ考え方の設定
          （ECSCanary10Percent5Minutes など）があります。
        </p>
        <p>
          AWS SAM（サーバーレスのアプリを定義するしくみ）を使うと、テンプレートに数行書くだけで、この段階的なデプロイを使えます。
        </p>
        <Bullets
          items={[
            <>
              <strong>AutoPublishAlias</strong>：コードが変わったら新しいバージョンを公開し、指定した名前のエイリアスを新しいバージョンに向けます。
            </>,
            <>
              <strong>DeploymentPreference の Type</strong>：Canary10Percent10Minutes のように、移し方を選びます。CodeDeploy の資源は自動で作られます。
            </>,
            <>
              <strong>Alarms</strong>：CloudWatch のアラームを指定すると、アラームが鳴ったときに自動でロールバックします。
            </>,
            <>
              <strong>Hooks</strong>：トラフィックを移す前（PreTraffic）と後（PostTraffic）に、確かめのための Lambda 関数を動かせます。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="rollback" title="テストとロールバック">
        <p>CodeDeploy には、デプロイの途中で確かめ、問題があれば戻すしくみがあります。</p>
        <Bullets
          items={[
            <>
              <strong>Lambda のフック</strong>：AppSpec ファイル（デプロイの手順を書くファイル）の hooks に、BeforeAllowTraffic（トラフィックを移す前）と
              AfterAllowTraffic（すべて移したあと）で動かす Lambda 関数を書けます。
            </>,
            <>
              <strong>自動のロールバック</strong>：デプロイが失敗したとき、または指定した監視のしきい値に達したときに、自動で戻すように設定できます。
            </>,
            <>
              <strong>ロールバックのしくみ</strong>：前の正常なリビジョンを、<strong>新しいデプロイ</strong>として入れ直します（新しいデプロイ ID が付きます）。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="beanstalk" title="Elastic Beanstalk のデプロイのポリシー">
        <p>
          AWS Elastic Beanstalk では、アプリの新しい版（アップロードしたソースバンドル）を、環境（アプリを動かすインスタンスなどのまとまり）にデプロイします。
          そのときの方式を、<strong>デプロイのポリシー</strong>で選びます。
        </p>
        <ArticleTable
          caption="Elastic Beanstalk のデプロイのポリシーの比べ方（AWS Elastic Beanstalk 開発者ガイドの表から）"
          head={["ポリシー", "動き", "失敗したときの影響", "止まらないか", "戻し方"]}
          rows={[
            ["一度に全部（All at once）", "すべてのインスタンスに一度に入れる。いちばん速い", "サービスが止まる", "止まる時間がある", "手で入れ直す"],
            ["ローリング", "一定の台数（バッチ）ずつ入れる。その間はバッチの分だけ台数が減る", "1つのバッチが止まる。それまでのバッチは新しい版のまま", "止まらない", "手で入れ直す"],
            ["追加バッチを使ったローリング", "先に追加のバッチを立ててから、ローリングで入れる。台数が減らない", "最初のバッチなら小さい。それ以外はローリングと同じ", "止まらない", "手で入れ直す"],
            ["イミュータブル", "新しい Auto Scaling グループに、新しいインスタンスをそろえて入れる", "小さい（元のインスタンスはそのまま）", "止まらない", "新しいインスタンスを終了させる"],
            ["トラフィック分割", "新しいインスタンスをそろえ、トラフィックの一部を決めた時間だけ送って試す（カナリアテスト）", "新しい版に送った割合の利用者に、一時的に影響", "止まらない", "トラフィックを戻し、新しいインスタンスを終了させる"],
            ["ブルー/グリーン（環境の URL の入れかえ）", "別の環境に新しい版を入れ、2つの環境の URL（CNAME）を入れかえる", "小さい", "止まらない", "URL を入れかえて戻す"],
          ]}
        />
        <Bullets
          items={[
            <>ローリングと追加バッチを使ったローリングは、ロードバランサーのある環境で使えます（単一インスタンスの環境では使えません）。</>,
            <>トラフィック分割は、Application Load Balancer を使う環境で使えます。</>,
            <>
              DNS の変更がいるのは、ブルー/グリーンだけです。ほかのポリシーは同じ環境の中で入れかえます。
            </>,
            <>
              ブルー/グリーンでは、Elastic Beanstalk が環境の中に作ったデータベースは、そのままでは新しい環境に引き継がれません。AWS の開発者ガイドは、本番のデータベースを環境から切り離して動かすことを条件にしています。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="signals" title="問題文の合図の言葉">
        <p>このサイトでは、問題文の次の言葉を、答えの方向を決める合図として読むことをおすすめします。</p>
        <ArticleTable
          caption="問題文の言葉と、考える選択肢"
          head={["問題文の言葉", "考える選択肢"]}
          rows={[
            ["「今の EC2 インスタンスのまま、少しずつ新しい版に入れかえたい」", "CodeDeploy のインプレース（OneAtATime・HalfAtATime など）"],
            ["「新しいインスタンスで試してから切り替えたい」「元の環境をすぐ戻せるように残したい」", "CodeDeploy のブルー/グリーン"],
            ["「Lambda の新しい版に、最初は 10% だけ流して、問題なければ残りを移したい」", "カナリア（LambdaCanary10Percent5Minutes など）"],
            ["「一定の間隔で、同じ割合ずつ移したい」", "線形（LambdaLinear10PercentEvery1Minute など）"],
            ["「エラーのアラームが鳴ったら、自動で前の版に戻したい」", "CodeDeploy の自動のロールバック（SAM なら Alarms）"],
            ["「トラフィックを移す前に、新しい版をテストする関数を動かしたい」", "BeforeAllowTraffic のフック（SAM なら PreTraffic）"],
            ["「Elastic Beanstalk で、いちばん速く出したい。短く止まってもよい」", "一度に全部（All at once）"],
            ["「Elastic Beanstalk で、デプロイ中も台数を減らしたくない」", "追加バッチを使ったローリング"],
            ["「Elastic Beanstalk で、失敗しても今のインスタンスに影響させたくない」", "イミュータブル"],
            ["「Elastic Beanstalk で、一部の利用者で新しい版を試したい」", "トラフィック分割"],
            ["「Elastic Beanstalk で、別の環境に用意して一気に切り替えたい」", "ブルー/グリーン（環境の URL の入れかえ）"],
          ]}
        />
        <p>
          DVA-C03 では、設定やログを読んで答える問題も出ます。勉強の順番は「
          <Link href="/articles/dva-study-method" className={LINK}>
            AWS DVA の勉強の進め方
          </Link>
          」に、試験の全体は「
          <Link href="/articles/dva-overview" className={LINK}>
            DVA-C03 とは
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>デプロイの方式の問題は、分野3の練習と、模擬試験で出てきます。</p>
        <ArticleCta title="分野3を練習する" href="/sets/dva-p3-01" label="分野3の練習 第1回を解く（登録なし）">
          「テストとデプロイ」から{SPEC.practice.total}問を、時間の制限なしで解けます。全問に解説つきです。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
