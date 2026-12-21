/*
  ================================================================
  /articles/dva-c02-c03：DVA-C02 と DVA-C03 の違い（配点の変化と、新しく入った範囲）（2026-12-21 の DVA-5）
  ================================================================
  変化の中身は、AWS の試験ガイドの「DVA-C02 と DVA-C03 の比較」のページ（src/lib/aws-sources.ts の comparison。
  2026-12-21 に日本語版と英語版を開いて確かめた）に書かれていることだけを書く。
  日本語版の「移動されたコンテンツ」の表は、行の中身がずれて読めるところがあったので、英語版の表で確かめた。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "dva-c02-c03";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "DVA-C02 はいつまで受けられましたか？",
    answerText: "DVA-C02 の最後の受験日は 2026年11月30日でした。DVA-C03 は 2026年12月1日から受けられます。今から受けるのは DVA-C03 です。",
  },
  {
    question: "DVA-C02 の参考書や問題集は使えますか？",
    answerText:
      "多くの内容は今も役に立ちます。分野の名前・問題数・時間・合格点は同じで、範囲の中身も大部分が残っています。ただし、配点が変わったことと、AI に関わる内容・署名付き URL・コンテナのデプロイなど新しく入った範囲は、C02 の教材には載っていません。新しく入ったところは、試験ガイドで足して勉強してください。",
  },
  {
    question: "AI のことはどのくらい勉強すればいいですか？",
    answerText:
      "試験ガイドで範囲の外とされているのは、基盤モデルの選び方・プロンプトの設計・RAG の設計・AI の安全のしくみの設計です。DVA-C03 で問われるのは、AI のサービスをアプリに安全に組み込むことと、AI の道具を開発・テスト・デプロイ・調査に使うことです。開発者の目線で、データの守り方とアクセスの管理を中心に押さえましょう。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.comparison, SRC.guideJa, SRC.domain2, SRC.inScope]}
      toc={[
        { id: "dates", title: "いつ変わったか" },
        { id: "same", title: "変わらないこと" },
        { id: "weights", title: "配点の変化" },
        { id: "new-task", title: "新しく入ったタスク 2.3（AI サービスを使うときの危険）" },
        { id: "added", title: "今あるタスクに足された内容" },
        { id: "moved", title: "場所が移った内容・まとめられた内容" },
        { id: "how", title: "C02 で勉強していた人がすること" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 デベロッパー アソシエイトは、2026年12月に新しい版の DVA-C03 に変わりました。いちばん大きな変化は、
        AI を使った開発と、AI のサービスを安全に使う内容が入ったことです。この記事では、AWS の試験ガイドの比較のページをもとに、
        前の版の DVA-C02 から何が変わったかをまとめます。
      </p>

      <ArticleSection id="dates" title="いつ変わったか">
        <ArticleTable
          caption="DVA-C02 と DVA-C03 の期間"
          head={["版", "期間"]}
          rows={[
            ["DVA-C02", "2026年11月30日まで（最終受験日）"],
            ["DVA-C03", "2026年12月1日から（申し込みの受付の開始）"],
          ]}
        />
        <p>今から受けるのは DVA-C03 です。このサイトの問題も、DVA-C03 だけに合わせています。</p>
      </ArticleSection>

      <ArticleSection id="same" title="変わらないこと">
        <Bullets
          items={[
            "問題数と時間：65問（採点される 50問＋採点されない 15問）・130分",
            "合格点：100〜1,000 の換算スコアで 720 以上。分野ごとの足切りはない",
            "4つの分野の並び：開発・セキュリティ・（テストと）デプロイ・トラブルシューティングと最適化",
          ]}
        />
        <p>
          試験の形と合格の条件はそのままです。くわしくは「
          <Link href="/articles/dva-overview" className={LINK}>
            DVA-C03 とは？
          </Link>
          」の記事をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="weights" title="配点の変化">
        <ArticleTable
          caption="分野の名前と配点（採点される問題に占める割合）"
          head={["分野", "DVA-C02", "DVA-C03"]}
          rows={[
            ["分野1：AWS のサービスによる開発", "32%", "30%"],
            ["分野2：セキュリティ", "26%", "26%"],
            ["分野3：デプロイ → テストとデプロイ", "24%", "22%"],
            ["分野4：トラブルシューティングと最適化", "18%", "22%"],
          ]}
        />
        <p>
          分野4「トラブルシューティングと最適化」が 18% から 22% に増え、分野1と分野3が少し減りました。
          分野3は名前が「デプロイ」から「テストとデプロイ」に変わり、テストの内容がこの分野にまとまりました。
        </p>
      </ArticleSection>

      <ArticleSection id="new-task" title="新しく入ったタスク 2.3（AI サービスを使うときの危険）">
        <p>
          分野2「セキュリティ」に、新しいタスク 2.3「AI サービスの利用とアプリ開発への組み込みに関わるセキュリティの危険を見つけて減らす」が入りました。
          中身は次の5つです。
        </p>
        <ArticleTable
          caption="タスク 2.3 のスキル（要約）"
          head={["スキル", "中身"]}
          rows={[
            ["アクセスの管理", "AI サービスを使う許可を申し込み、管理する"],
            ["データを送るときの守り", "VPC エンドポイントで私的な道を通す、入出力が AI のモデルの学習に使われないようにする"],
            ["入出力のフィルター", "不適切な内容のフィルター、機密情報の検出と個人情報の伏せ字、話題の拒否、プロンプトインジェクション（AI をだます入力）への対策"],
            ["AI エージェントの守り", "エージェントが道具を使ってよいかの認可、セッションの分離、大事な操作の前に人が承認するしくみ"],
            ["ログの守り", "AI サービスとのやり取りの記録（ログ）の中にある機密の内容を守る"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="added" title="今あるタスクに足された内容">
        <ArticleTable
          caption="DVA-C03 で今あるタスクに足された内容（要約）"
          head={["タスク", "足された内容"]}
          rows={[
            ["1.1 コードを書く", "AI の道具でのコードの生成・レビュー・改善、AWS の AI サービスをアプリに組み込む"],
            ["2.1 認証と認可", "S3 と CloudFront の署名付き URL で、時間を区切った安全なアクセスを渡す"],
            ["3.1 デプロイするものを用意する", "ECR でのコンテナイメージの作成と管理（Dockerfile・タグ・ライフサイクルのポリシー）"],
            ["3.2 テスト", "AI の道具でのテストの生成と、くり返すテストの自動化"],
            ["3.3 デプロイ", "ECS・EKS へのコンテナのデプロイ（タスク定義・マニフェスト・Fargate・ローリング更新）、AI の道具で CI/CD を助ける"],
            ["4.1 原因を調べる", "AI の道具でエラーを分析し、直し方の案を出す"],
            ["4.3 最適化", "AI の道具で、遅いところやむだな使い方を見つける"],
          ]}
        />
        <p>
          AI の道具として、範囲のサービスの一覧に Kiro・Amazon Bedrock・Amazon Bedrock AgentCore・Amazon Quick が入りました。
          ほかに、コンテナ（ECR・ECS・EKS）と署名付き URL も、DVA-C03 でしっかり問われる内容になりました。
        </p>
      </ArticleSection>

      <ArticleSection id="moved" title="場所が移った内容・まとめられた内容">
        <p>次の内容は、範囲はそのままで、出題される分野やタスクが移りました。</p>
        <ArticleTable
          caption="移った内容（試験ガイドの比較の表より）"
          head={["内容", "DVA-C02", "DVA-C03"]}
          rows={[
            ["AWS SAM での単体テスト", "タスク 1.1", "タスク 3.2"],
            ["Lambda 関数の性能の調整", "タスク 1.2", "タスク 4.3"],
            ["データのシリアル化と逆シリアル化", "タスク 1.3", "タスク 1.1"],
            ["API Gateway のステージとカスタムドメイン", "タスク 3.4", "タスク 3.1"],
          ]}
        />
        <p>
          また、細かく分かれていたスキルが、いくつかまとめられました。たとえば DynamoDB は、C02 では
          「パーティションキーの設計」「整合性のモデル」「クエリとスキャン」「キーとインデックス」の4つのスキルでしたが、
          C03 では1つのスキルにまとまっています。試験ガイドには「まとめても、大事なスキルの重みが下がるわけではない」と書かれています。
          DynamoDB の要点は「
          <Link href="/articles/dva-dynamodb" className={LINK}>
            DynamoDB の要点
          </Link>
          」の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="how" title="C02 で勉強していた人がすること">
        <Bullets
          items={[
            "配点が増えた分野4（ログ・メトリクス・トレース・同時実行・キャッシュ）を厚めに見直す",
            "タスク 2.3（AI サービスを使うときの危険）を、試験ガイドのスキルの一覧で確かめる",
            "署名付き URL、ECR のイメージ、ECS・EKS へのデプロイを、手を動かして一度試す",
            "AI の道具は、コードの生成・テスト・調べものに使う、開発者の目線で押さえる",
          ]}
        />
        <ArticleCta title="DVA-C03 の形で解いてみる" href="/sets/dva-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          このサイトの問題は、DVA-C03 の範囲だけで作っています。分野2「セキュリティ」の練習の回には、新しいタスク 2.3 の内容の問題も入っています。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
