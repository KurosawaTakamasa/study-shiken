/*
  ================================================================
  /articles/aif-security-governance：AI システムのセキュリティとガバナンス（2026-11-29 の「AWS AI の記事を増やす」）
  ================================================================
  AWS 認定 AI プラクティショナー（AIF-C01）の分野5（AI ソリューションのセキュリティ、コンプライアンス、ガバナンス）で
  名前が挙がるしくみとサービス（責任共有モデル・IAM・暗号化・AWS PrivateLink・Amazon Macie・AWS Config・
  AWS CloudTrail・AWS Audit Manager など）と、データのガバナンスの考え方をまとめた記事。

  サービスの機能・名前は、2026-11-29 に AWS の公式のページ（試験ガイドの分野5のページ、各サービスのユーザーガイドの日本語版、
  Amazon Bedrock のユーザーガイドの日本語版）で確かめたことだけを書き、末尾に出典を載せる。名前は日本語のページに合わせた。
  - AWS Audit Manager は、ユーザーガイドに「新規顧客に公開されなくなりました」とあるので、そのことを書き添えた。
    また、試験ガイドの分野5の例には Audit Manager の名前は出てこない（出てくるのは Config・Inspector・Artifact・CloudTrail・Trusted Advisor）。
  - 料金や細かい設定の値はよく変わるので書かない。
  部品の使い方は src/components/article/ArticlePage.tsx。
  問題プールの正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-security-governance";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "AWS Config と AWS CloudTrail は、何が違いますか？",
    answerText:
      "AWS Config は、AWS のリソースの「設定」とその変化の履歴を記録し、ルールに合っているかを評価します。AWS CloudTrail は、ユーザー・ロール・AWS のサービスが行った「操作（API の呼び出しなど）」をイベントとして記録します。「どう設定されているか」が Config、「だれが何をしたか」が CloudTrail と覚えると区別しやすくなります。",
  },
  {
    question: "Amazon Macie は、どこにあるデータを調べますか？",
    answerText:
      "Amazon Macie は、Amazon S3 に保存されたデータを調べます。機械学習とパターンマッチングで、個人を特定できる情報（PII）などの機密データを見つけ、S3 のバケットが公開されていないかなどの設定も評価します。",
  },
  {
    question: "Amazon Bedrock を使うと、責任共有モデルの「お客様の責任」はなくなりますか？",
    answerText:
      "なくなりません。Amazon Bedrock のユーザーガイドは、AWS はインフラストラクチャを守る責任を持ち、利用者はそこに置くコンテンツの管理と、使うサービスのセキュリティの設定に責任を持つと説明しています。だれにどの権限を与えるか（IAM）や、データの暗号化・ログの設定は、利用者が決めることです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.secgovDomain5Ja,
        SRC.secgovDomain5En,
        SRC.secgovSharedResponsibility,
        SRC.secgovIamBestPractices,
        SRC.secgovBedrockIam,
        SRC.secgovBedrockDataProtection,
        SRC.secgovBedrockEncryption,
        SRC.secgovKms,
        SRC.secgovBedrockPrivateLink,
        SRC.secgovMacie,
        SRC.secgovConfig,
        SRC.secgovCloudTrail,
        SRC.secgovBedrockCloudTrail,
        SRC.secgovBedrockInvocationLogging,
        SRC.secgovAuditManager,
        SRC.secgovInspector,
        SRC.secgovArtifact,
        SRC.secgovTrustedAdvisor,
        SRC.secgovBedrockDataRetention,
        SRC.secgovModelCards,
        SRC.secgovAgentCoreIdentity,
        SRC.secgovScopingMatrix,
      ]}
      toc={[
        { id: "scope", title: "分野5で問われること" },
        { id: "shared", title: "AWS 責任共有モデル" },
        { id: "iam", title: "IAM：だれに何を許すか" },
        { id: "encryption", title: "暗号化と AWS PrivateLink" },
        { id: "services", title: "見つける・記録する・監査するサービス" },
        { id: "data-governance", title: "データのガバナンス" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 AI プラクティショナー（AIF-C01）の分野5は、AI のシステムを安全に守り、決まりに沿って管理する方法を問う分野です。
        配点は 14% で、AWS のセキュリティのサービスの名前がたくさん出てきます。この記事では、試験ガイドで名前が挙がるしくみとサービスを、
        「何のためのものか」で整理します。分野全体の位置づけは「
        <Link href="/articles/aif-domains" className={LINK}>
          出題範囲の5つの分野で問われること
        </Link>
        」をご覧ください。
      </p>

      <ArticleSection id="scope" title="分野5で問われること">
        <p>試験ガイドの分野5には、次の2つの課題（タスクステートメント）があります。</p>
        <ArticleTable
          caption="分野5の課題と、例として名前が挙がるもの（日本語の試験ガイドより）"
          head={["課題", "例として挙がるもの"]}
          rows={[
            [
              "5.1 AI システムを保護する方法を説明する",
              "IAM ロール・ポリシー・アクセス許可、暗号化、Amazon Macie、AWS PrivateLink、AWS 責任共有モデル、Amazon Bedrock AgentCore Identity、AgentCore のポリシー、Amazon Bedrock Guardrails、データリネージュ、Amazon SageMaker Model Cards、プロンプトインジェクション、データリークの防止 など",
            ],
            [
              "5.2 AI システムのガバナンスとコンプライアンス規制を認識する",
              "AWS Config、Amazon Inspector、AWS Artifact、AWS CloudTrail、AWS Trusted Advisor、データのライフサイクル・ログ記録・レジデンシー・保持、生成 AI セキュリティスコーピングマトリックス など",
            ],
          ]}
        />
        <p>
          ガバナンスは「組織として決まりを作り、それが守られているかを確かめるしくみ」、コンプライアンスは「法律や業界の基準、社内の決まりに従うこと」です。
          どちらも、サービスの名前と「そのサービスで何が分かるか」を結びつけて覚えるのが近道です。
        </p>
      </ArticleSection>

      <ArticleSection id="shared" title="AWS 責任共有モデル">
        <p>
          AWS 責任共有モデルは、セキュリティの責任を AWS と利用者（お客様）で分け合う考え方です。AWS の説明では、AWS の責任を「クラウド<strong>の</strong>
          セキュリティ」、お客様の責任を「クラウド<strong>における</strong>セキュリティ」と呼んで区別しています。
        </p>
        <ArticleTable
          caption="責任共有モデルの分け方（AWS の責任共有モデルのページより）"
          head={["だれの責任", "主な中身"]}
          rows={[
            ["AWS（クラウドのセキュリティ）", "AWS のサービスを動かすインフラストラクチャ（ハードウェア、ソフトウェア、ネットワーク、施設）を守る"],
            [
              "お客様（クラウドにおけるセキュリティ）",
              "データの管理（暗号化の設定を含む）、IAM での適切な権限の付与、使うサービスのセキュリティの設定。EC2 のようなサービスでは、OS の更新やセキュリティグループの設定も含む",
            ],
          ]}
        />
        <p>
          どこまでがお客様の責任になるかは、選ぶサービスによって変わります。Amazon S3 のように AWS が OS やプラットフォームまで運用するサービスでは、
          お客様の仕事は主に「データ」と「権限」の管理になります。Amazon Bedrock のユーザーガイドも、データの保護にこのモデルが当てはまり、
          利用者はそこに置くコンテンツの管理とセキュリティの設定に責任を持つと説明しています。
        </p>
        <p>
          また、パッチの管理・構成の管理・意識とトレーニングは「共有統制」の例とされています。たとえばトレーニングは、AWS は AWS の従業員に、
          お客様はお客様の従業員に行う、という分け方です。
        </p>
      </ArticleSection>

      <ArticleSection id="iam" title="IAM：だれに何を許すか">
        <p>
          AWS Identity and Access Management（IAM）は、AWS のリソースへのアクセスを管理するサービスです。だれがサインインできるか（認証）と、
          だれが何を使ってよいか（認可。アクセス許可を与えること）を決めます。Amazon Bedrock のユーザーガイドも、だれをサインインさせ、だれに Amazon Bedrock のリソースの使用を許可するかを、IAM で制御すると説明しています。
        </p>
        <p>IAM のベストプラクティス（おすすめの使い方）のうち、AI のシステムでも大事なものは次のとおりです。</p>
        <Bullets
          items={[
            "最小特権：仕事に必要な権限だけを与える",
            "一時的な認証情報を使う：人は ID プロバイダーとのフェデレーションで、アプリ（ワークロード）は IAM ロールで（長く使い続ける認証情報を配らない）",
            "多要素認証（MFA）を必須にする",
            "ルートユーザー（すべての AWS のサービスとリソースへの完全なアクセス権を持つ、最初のサインイン用の ID）を日常の作業に使わない",
            "使っていないユーザー・ロール・権限を定期的に見直して消す",
          ]}
        />
        <p>
          AI エージェントの場合は、Amazon Bedrock AgentCore Identity という、エージェント用の ID と認証情報を管理するサービスもあります。
          エージェントやツールが、利用者に代わって AWS のリソースや外部のサービスに安全にアクセスできるようにするためのものです。
        </p>
      </ArticleSection>

      <ArticleSection id="encryption" title="暗号化と AWS PrivateLink">
        <p>
          暗号化は、データを、鍵を持つ人にしか読めない形に変えることです。試験ガイドは「保管中」と「転送中」の暗号化の両方を挙げています。
        </p>
        <ArticleTable
          caption="2つの暗号化（Amazon Bedrock のユーザーガイドより）"
          head={["種類", "意味", "Amazon Bedrock の例"]}
          rows={[
            ["転送中の暗号化", "ネットワークを流れている間のデータを守る", "API とコンソールへのリクエストに、安全な SSL/TLS の接続を使う"],
            [
              "保管中の暗号化",
              "ディスクなどに保存されているデータを守る",
              "AWS Key Management Service（AWS KMS）の鍵で、カスタムモデル・エージェント・ナレッジベースのデータの取り込みなどを暗号化できる",
            ],
          ]}
        />
        <p>
          AWS KMS は、暗号化に使う鍵を作って管理するサービスです。キーポリシーを使って、信頼できる人だけが鍵を使えるように制限できます。
        </p>
        <p>
          AWS PrivateLink は、VPC と AWS のサービスの間に、プライベートな接続を作るしくみです。Amazon Bedrock の場合、VPC（AWS の中に作る自分専用のネットワーク）に
          インターフェイス VPC エンドポイントを作ると、インターネットゲートウェイや NAT デバイスなどを使わずに、VPC の中にあるかのように Amazon Bedrock を呼び出せます。
          エンドポイントポリシーを付けて、そのエンドポイントで許す操作を絞ることもできます。
        </p>
        <p>
          「データをインターネットに出したくない」「社内のネットワークから閉じた形で生成 AI を使いたい」という場面で思い出したいのが PrivateLink です。
        </p>
      </ArticleSection>

      <ArticleSection id="services" title="見つける・記録する・監査するサービス">
        <p>分野5で名前が挙がるサービスは、役割で分けると覚えやすくなります。</p>
        <ArticleTable
          caption="セキュリティとガバナンスのサービスの役割（各サービスのユーザーガイドより）"
          head={["サービス", "何をするか", "思い出したい場面"]}
          rows={[
            [
              "Amazon Macie",
              "機械学習とパターンマッチングで、Amazon S3 の中の機密データ（個人を特定できる情報など）を見つける。バケットが公開されていないかなども評価する",
              "学習用のデータに個人情報がまざっていないか確かめたい",
            ],
            [
              "AWS Config",
              "AWS のリソースの設定と、その変化の履歴を記録する。ルールを使って、設定が決まりに合っているかを評価する",
              "設定が社内の決まりに合っているかを続けて確かめたい",
            ],
            [
              "AWS CloudTrail",
              "ユーザー・ロール・AWS のサービスが行った操作をイベントとして記録する。Amazon Bedrock への API の呼び出しも記録される",
              "だれが、いつ、何をしたかをあとから調べたい",
            ],
            [
              "Amazon Inspector",
              "EC2 インスタンス・ECR のコンテナイメージ・Lambda 関数を、ソフトウェアの脆弱性や意図しないネットワークの露出について続けてスキャンする",
              "AI のアプリを動かす環境の脆弱性を見つけたい",
            ],
            [
              "AWS Artifact",
              "AWS のセキュリティとコンプライアンスの文書（ISO・PCI・SOC などのレポート）をダウンロードできる",
              "監査人に、AWS 側が基準を満たしている証拠を見せたい",
            ],
            [
              "AWS Trusted Advisor",
              "AWS の環境を調べ、費用の削減・可用性・性能・セキュリティの改善点をすすめる",
              "環境全体の改善点をまとめて知りたい",
            ],
            [
              "AWS Audit Manager",
              "AWS の使い方を続けて監査し、監査に使う証拠の集め方を自動にする。標準のフレームワークから評価を作れる",
              "監査のための証拠をまとめて用意したい",
            ],
          ]}
        />
        <Bullets
          items={[
            "Amazon Macie のユーザーガイドが、調べる対象として説明しているのは Amazon S3 のデータです。",
            "AWS Config は「設定（状態）」、AWS CloudTrail は「操作（行動）」の記録です。",
            "AWS Artifact の文書は AWS 側の証明です。利用者が自分のシステムのセキュリティとコンプライアンスを示す文書を用意する責任は、利用者にあります（責任共有モデル）。",
            "AWS Audit Manager は、ユーザーガイドに「新規顧客に公開されなくなりました」とあります（既存の利用者は使い続けられます）。また、試験ガイドの分野5の例には名前が出てきません。",
          ]}
        />
        <p>
          生成 AI では、モデルへの入力（プロンプト）と出力そのものを残したいこともあります。Amazon Bedrock には「モデル呼び出しログ記録」があり、
          呼び出しのリクエスト・レスポンス・メタデータを Amazon CloudWatch Logs や Amazon S3 に送れます。この機能は最初は無効になっているので、使うときは自分で有効にします。
        </p>
      </ArticleSection>

      <ArticleSection id="data-governance" title="データのガバナンス">
        <p>
          AI はデータで動くので、データの扱いを決めておくことがガバナンスの中心になります。試験ガイドは、データのガバナンスの考え方として、
          データのライフサイクル・ログ記録・レジデンシー・モニタリング・保持などを挙げています。
        </p>
        <ArticleTable
          caption="データのガバナンスで考えること（試験ガイドの言葉を、このサイトで説明したもの）"
          head={["考えること", "意味"]}
          rows={[
            ["データのライフサイクル", "データを集めてから、使い、保存し、消すまでの流れを決めて管理する"],
            ["レジデンシー", "データをどの国・地域に置くか。法律や社内の決まりで、置ける場所が決まっていることがある"],
            ["保持", "データやログをどれだけの期間残すか、いつ消すか"],
            ["ログ記録・モニタリング", "だれがデータやモデルを使ったかを記録し、おかしな使い方がないかを見守る"],
            ["データリネージュ・カタログ化", "データがどこから来て、どう加工されたか（出どころ）を記録し、どんなデータがあるかを一覧にする"],
          ]}
        />
        <p>
          AWS のサービスにも、これらを助ける機能があります。たとえば Amazon Bedrock は、推論のリクエストのプロンプトと出力を保持するかどうかを、
          AWS リージョンごとに設定できます。Amazon SageMaker Model Cards は、モデルの使用目的・リスク評価・学習の詳細・評価の結果などを1か所に記録して、
          ガバナンスや監査に役立てる機能です。
        </p>
        <p>
          組織の進め方としては、決まり（ポリシー）を作り、定期的に見直すことも試験ガイドに挙がっています。その枠組みの例が「生成 AI セキュリティスコーピングマトリックス」です。
          AWS のページでは、生成 AI の使い方を、自分たちがモデルとデータをどれだけ持つかによって、次の5つの範囲（スコープ）に分けています。
        </p>
        <ArticleTable
          caption="生成 AI セキュリティスコーピングマトリックスの5つのスコープ（AWS のページより。名前はこのサイトで日本語にしたもの）"
          head={["スコープ", "使い方"]}
          rows={[
            ["1 消費者向けアプリ", "公開されている第三者の生成 AI のサービスを使う"],
            ["2 企業向けアプリ", "生成 AI の機能が入った、第三者の企業向けアプリを使う"],
            ["3 事前学習済みモデル", "既存の基盤モデルを API で呼び出して、自分のアプリを作る（例：Amazon Bedrock と RAG のチャットボット）"],
            ["4 ファインチューニングしたモデル", "既存の基盤モデルを、自社のデータでファインチューニングして使う"],
            ["5 自分で学習させたモデル", "自分のデータで、モデルを一から学習させる"],
          ]}
        />
        <p>
          番号が大きいほど、組織が持つ（自分たちのものにする）モデルとデータの部分が大きくなります。AWS のページは、まず自分の使い方がどのスコープに当たるかを決め、
          そのうえで優先する対策を考える、という順で説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>
          分野5は、サービスの名前と役割の組み合わせを問題で確かめると覚えやすい分野です。ガードレールなど Amazon Bedrock の機能は「
          <Link href="/articles/aif-bedrock" className={LINK}>
            Amazon Bedrock の基本
          </Link>
          」でも説明しています。
        </p>
        <ArticleCta title="分野5（セキュリティとガバナンス）を練習する" href="/sets/aif-p5-01" label="分野5の練習 第1回を解く（10問・登録なし）">
          責任共有モデル・IAM・暗号化・監査のサービスなど、この記事で扱ったことを問題で確かめられます。全問に解説つき。
        </ArticleCta>
        <ArticleCta title="本番と同じ形で力を確かめる" href="/sets/aif-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。終わると分野別の正答率が出るので、分野5の仕上がりも確かめられます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
