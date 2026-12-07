/*
  ================================================================
  /articles/clf-cloudwatch-cloudtrail-config：CloudWatch・CloudTrail・Config の違い（監視・操作の記録・設定の記録）（2026-12-07）
  ================================================================
  AWS 認定 クラウドプラクティショナー（CLF-C02）の分野2（タスク 2.2）の記事。
  試験ガイドのタスク 2.2 は「ガバナンスとコンプライアンスに役立つサービス」の例として、CloudWatch での監視、
  CloudTrail と Config での監査を挙げています。名前の似た3つのサービスを、「何を記録するか」で見分けられるようにまとめます。

  ■ 出典の扱い
    各サービスの役割・イベント履歴の 90日・管理イベントとデータイベント・アラームの状態と動作・Config のルールと適合パックは、
    2026-12-07 に AWS の公式の文書（CloudWatch・CloudTrail・Config のユーザーガイド。英語版）と CLF-C02 の試験ガイドを開いて
    確かめたことだけを書いています（src/lib/aws-sources.ts の cloudwatch〜・cloudtrail〜・config〜）。
    公式の文をそのまま写さず、自分の言葉でまとめます。料金の金額は書きません。

  ■ 問題プールとの関係
    問題プール（content/questions/）の問題の正解・解説は書きません（記事はだれでも読めるため。CLAUDE.md のルール1）。
    「見分ける問い」の例は、この記事のために考えたものです。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";
import type { ReactNode } from "react";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED_1207, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "clf-cloudwatch-cloudtrail-config";
export const metadata = articleMetadata(SLUG);

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 見分ける練習の1問（状況と、開くと出る答え）。
 * <details> と <summary> ＝ クリックで開け閉めできる HTML の要素。先に自分で考えてから答えを開けるようにします。
 *
 * @param props.situation 状況（何を知りたいか）
 * @param props.answer 答えのサービス
 * @param props.children 理由
 */
function Practice({ situation, answer, children }: { situation: string; answer: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-line p-3">
      <p className="font-bold">状況：{situation}</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-navy underline underline-offset-4">答えを見る</summary>
        <p className="mt-2">
          <span className="font-bold">{answer}</span>。{children}
        </p>
      </details>
    </div>
  );
}

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "CloudWatch と CloudTrail は、何が違いますか？",
    answerText:
      "CloudWatch は、リソースやアプリケーションの状態（CPU の使用率などのメトリクスやログ）を見て、しきい値を超えたらアラームで知らせるサービスです。CloudTrail は、だれが（どのユーザー・ロール・サービスが）どの操作をしたかを、イベントとして記録するサービスです。「どんな状態か」なら CloudWatch、「だれが何をしたか」なら CloudTrail です。",
  },
  {
    question: "CloudTrail は、設定しなくても記録されますか？",
    answerText:
      "イベント履歴で、リージョンごとに過去90日分の管理イベントを、追加の料金なしで見られます。90日より長く残したいときや、データイベント（S3 のオブジェクトの読み書きなど）も記録したいときは、証跡（トレイル）などを作ります。証跡は、イベントを S3 バケットに届けて保存します。",
  },
  {
    question: "CloudTrail と Config は、どちらも「監査」に使うのに、何が違いますか？",
    answerText:
      "CloudTrail は「操作（API の呼び出し）」を記録し、Config は「リソースの設定とその変化」を記録します。たとえば、セキュリティグループの設定が、いつ・どう変わったかの履歴を見たり、決めたルールに合っているかを評価したりするのは Config です。その変更の操作をだれがしたかを調べるのは CloudTrail です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED_1207}
      sources={[
        SRC.cloudwatch,
        SRC.cloudwatchAlarms,
        SRC.cloudwatchLogs,
        SRC.cloudtrail,
        SRC.cloudtrailEventHistory,
        SRC.cloudtrailManagementEvents,
        SRC.config,
        SRC.configRules,
        SRC.domain2,
      ]}
      toc={[
        { id: "summary", title: "ひとことで言うと" },
        { id: "exam", title: "試験ガイドでの位置づけ" },
        { id: "cloudwatch", title: "Amazon CloudWatch：状態の監視" },
        { id: "cloudtrail", title: "AWS CloudTrail：操作の記録" },
        { id: "config", title: "AWS Config：設定の記録と評価" },
        { id: "practice-q", title: "見分ける練習" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Amazon CloudWatch・AWS CloudTrail・AWS Config は、どれも「AWS の中で起きていることを記録して見る」ためのサービスなので、まちがえやすい組み合わせです。
        AWS 認定 クラウドプラクティショナー（CLF-C02）では、「この目的に使うのはどれか」を選ぶ問題でよく並びます。
        この記事では、AWS の公式の文書をもとに、3つのサービスを「何を記録するか」で見分ける方法をまとめます。
      </p>

      <ArticleSection id="summary" title="ひとことで言うと">
        <ArticleTable
          caption="3つのサービスの見分け方"
          head={["サービス", "記録・監視するもの", "答えられる問い", "試験ガイドでの言い方"]}
          rows={[
            ["Amazon CloudWatch", "リソースとアプリケーションの状態（メトリクス・ログ）", "今どんな状態か。しきい値を超えていないか", "監視"],
            ["AWS CloudTrail", "ユーザー・ロール・サービスの操作（API の呼び出し）", "だれが・いつ・何をしたか", "監査"],
            ["AWS Config", "リソースの設定と、その変化の履歴", "設定がどう変わったか。決まりに合っているか", "監査"],
          ]}
        />
        <p>
          迷ったら、問題文が<strong>「状態」「操作」「設定」</strong>のどれを知りたがっているかを考えると、見分けやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="exam" title="試験ガイドでの位置づけ">
        <p>
          CLF-C02 の試験ガイドでは、分野2「セキュリティとコンプライアンス」のタスク 2.2 に、ガバナンスとコンプライアンスに役立つサービスを見分けるスキルとして、
          CloudWatch での監視、CloudTrail と Config での監査が例に挙がっています。同じタスクには、「クラウドのセキュリティに関係するログを、どこで取り、どこで見つけるか」の知識もあります。
        </p>
        <p>
          分野2の全体は「
          <Link href="/articles/clf-domains" className={LINK}>
            CLF-C02 の出題範囲
          </Link>
          」に、同じ分野の責任共有モデルは「
          <Link href="/articles/clf-shared-responsibility" className={LINK}>
            CLF の責任共有モデル
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="cloudwatch" title="Amazon CloudWatch：状態の監視">
        <p>CloudWatch は、AWS のリソースと、AWS で動かすアプリケーションを、リアルタイムで監視するサービスです。主な機能は次の4つです。</p>
        <ArticleTable
          caption="CloudWatch の主な機能（Amazon CloudWatch のユーザーガイドから）"
          head={["機能", "中身"]}
          rows={[
            ["メトリクス", "性能のデータ（CPU の使用率など）を、決めた間隔で集めて追う。多くの AWS のサービスは、基本のメトリクスを無料で自動で送る"],
            ["アラーム", "メトリクスを、決めたしきい値と比べ続ける。状態が変わったら、SNS のトピックへの通知・EC2 の操作・EC2 Auto Scaling の操作などを行う"],
            ["ログ（CloudWatch Logs）", "EC2 インスタンス・CloudTrail・Route 53 などのログを1か所に集めて、保存し、見る。既定では期限なしで残る（1日〜10年の保存期間も決められる）"],
            ["ダッシュボード", "メトリクスとログを、1つの画面にグラフなどでまとめて見る"],
          ]}
        />
        <p>
          アラームには、OK（しきい値の内側）・ALARM（しきい値を超えた）・INSUFFICIENT_DATA（データが足りず判断できない）の3つの状態があります。
          たとえば「EC2 の CPU の使用率が 80% を超えたら担当者にメールで知らせたい」は、CloudWatch のアラームから SNS のトピックへ通知する形で作れます。
        </p>
      </ArticleSection>

      <ArticleSection id="cloudtrail" title="AWS CloudTrail：操作の記録">
        <p>
          CloudTrail は、ユーザー・ロール・AWS のサービスが行った操作を、イベントとして記録するサービスです。マネジメントコンソール・AWS CLI・SDK・API の
          どこから行った操作も記録されます。記録の見方には、次の3つがあります。
        </p>
        <ArticleTable
          caption="CloudTrail のイベントの残し方（AWS CloudTrail のユーザーガイドから）"
          head={["残し方", "中身"]}
          rows={[
            ["イベント履歴", "リージョンごとに、過去90日分の管理イベントを見る・検索する・ダウンロードする。見るだけなら CloudTrail の料金はかからない"],
            ["証跡（トレイル）", "イベントを S3 バケットに届けて保存する（CloudWatch Logs や EventBridge にも送れる）。管理イベントの1つめのコピーは CloudTrail の料金なし（S3 の保存料金はかかる）"],
            ["CloudTrail Lake", "イベントを集めて保存し、問い合わせて分析するための、マネージドのデータレイク"],
          ]}
        />
        <p>記録されるイベントの種類も、区別しておきます。</p>
        <Bullets
          items={[
            <>
              <strong>管理イベント</strong>：リソースの管理の操作（たとえば EC2 インスタンスを起動する、IAM のロールにポリシーを付ける）。証跡は既定でこれを記録します。
            </>,
            <>
              <strong>データイベント</strong>：リソースの中のデータへの操作（たとえば S3 のオブジェクトの読み書き）。既定では記録されず、追加の料金がかかります。
            </>,
            <>
              <strong>Insights イベント</strong>：API の呼び出しの回数やエラーの割合が、いつもと違う動きをしたことを見つけるためのもの。これも既定では記録されません。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="config" title="AWS Config：設定の記録と評価">
        <p>
          Config は、アカウントの中の AWS のリソースの設定を、くわしく記録するサービスです。リソースどうしのつながりや、過去にどう設定されていたかも見られるので、
          設定や関係が時間とともにどう変わったかを追えます。記録するリソースの種類は、自分で選べます。
        </p>
        <ArticleTable
          caption="Config の主な機能（AWS Config のデベロッパーガイドから）"
          head={["機能", "中身"]}
          rows={[
            ["設定の履歴", "リソースが作られた・変えられた・消されたことと、その前後の設定を残す。変化があれば通知もできる"],
            ["Config ルール", "あるべき設定をルールとして決め、リソースがルールに合っているか（準拠しているか）を評価する。合っていないリソースには印を付けて知らせる。AWS が用意したマネージドルールと、自分で作るカスタムルールがある"],
            ["適合パック", "複数のルールを、1つのまとまりとして配置して見張る"],
            ["修復", "ルールに合っていないリソースを、直すための操作を設定できる"],
            ["アグリゲーター", "複数のアカウントとリージョンのリソースと準拠の状況を、1か所でまとめて見る"],
          ]}
        />
        <p>
          たとえば「すべての S3 バケットで暗号化が有効になっているかを、ずっと確かめたい」「設定が決まりから外れたら知らせてほしい」は、Config ルールの役目です。
        </p>
      </ArticleSection>

      <ArticleSection id="practice-q" title="見分ける練習">
        <p>次の状況に合うサービスはどれでしょうか。先に考えてから、答えを開いてください。</p>
        <div className="space-y-3">
          <Practice situation="昨日の夜、本番の EC2 インスタンスがだれかに停止された。だれが停止したのかを調べたい。" answer="AWS CloudTrail">
            「だれが・何をしたか」は操作の記録です。インスタンスの停止は管理イベントなので、90日以内ならイベント履歴で調べられます。
          </Practice>
          <Practice situation="Web サーバーの CPU の使用率が高い状態が続いたら、運用の担当者に通知したい。" answer="Amazon CloudWatch">
            リソースの状態（メトリクス）をしきい値と比べて知らせるのは、CloudWatch のアラームです。通知は SNS のトピックを使います。
          </Practice>
          <Practice
            situation="セキュリティグループで、すべての送信元に SSH のポートが開いていないかを、すべてのリソースについてずっと確かめたい。"
            answer="AWS Config"
          >
            設定が決まりに合っているかを評価し続けるのは、Config ルールです。合っていないリソースには印が付き、通知もできます。
          </Practice>
          <Practice situation="アプリケーションのログを1か所に集めて、あとから検索したい。" answer="Amazon CloudWatch（CloudWatch Logs）">
            アプリケーションやサービスのログを集めて保存するのは CloudWatch Logs です。CloudTrail が記録するのは AWS への操作で、アプリケーションのログではありません。
          </Practice>
        </div>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>監視と監査のサービスは、分野2の練習と模擬試験で、ほかのセキュリティのサービス（IAM・GuardDuty・Inspector など）とあわせて出てきます。</p>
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
