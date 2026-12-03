/*
  ================================================================
  /articles/clf-pricing-support：料金のしくみとサポートプラン（購入オプション・無料利用枠・コスト管理の道具・サポートプラン）
  ================================================================
  AWS 認定 クラウドプラクティショナー（CLF-C02）の分野4（請求、料金、サポート）の記事。2026-12-03 に書いた。
  料金のモデル・割引の条件・道具の役割・サポートプランの中身は、2026-12-03 に AWS の公式のページ（EC2 の料金のページ、
  Savings Plans・EC2・Billing・Cost Management・Data Exports のユーザーガイド、AWS サポートのページとユーザーガイド）を
  開いて確かめたことだけを書き、末尾に出典を載せる（URL は src/lib/aws-sources.ts）。
  割引率は、公式の書き方どおり「最大○%」と書く。金額の細かい表（料金の段階）は変わりやすいので、下限の額だけにする。

  ■ サポートプランの決まり（開発者の決定。docs/spec/13-aws-clf-saa.md の 2-8、kamokub-cert-question-author のスキル）
    「今のプラン」として書くのは、ベーシック・Business Support+・Enterprise Support・Unified Operations だけ。
    Developer・Business・Enterprise On-Ramp は、古い資料で見かけたときに迷わないよう「2027-01-01 に終わる」とだけ書く
    （AWS Support ユーザーガイドのお知らせで確認）。
    Cost and Usage Report は今の名前「AWS Data Exports の CUR 2.0」で書き、試験ガイドの名前と違うことを一言そえる。

  問題プール（content/questions/）の問題の正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "clf-pricing-support";
export const metadata = articleMetadata(SLUG);

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "Savings Plans とリザーブドインスタンスは、どちらを使うのがよいですか？",
    answerText:
      "Amazon EC2 のユーザーガイドは、リザーブドインスタンスより Savings Plans をすすめています。リザーブドインスタンスは決まったインスタンスの構成を約束するのに対し、Savings Plans は1時間あたりの利用額（USD）を約束するので、使うインスタンスを柔軟に変えられるためです。",
  },
  {
    question: "使う前に、月の料金がどのくらいになるかを知る方法はありますか？",
    answerText:
      "AWS 料金見積りツール（AWS Pricing Calculator）を使います。無料のウェブの道具で、使うサービスと設定を入れると、前払い・月ごと・年ごとの見積りが出ます。見積りには税は含まれません。",
  },
  {
    question: "デベロッパーサポートやビジネスサポートは、今も選べますか？",
    answerText:
      "AWS Support のユーザーガイドによると、Developer Support と Business Support は 2027年1月1日に終わり、Enterprise On-Ramp も同じ日に終わります。今のプランは、ベーシック・Business Support+・Enterprise Support・Unified Operations の4つです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.ec2Pricing,
        SRC.savingsPlansWhatIs,
        SRC.savingsPlansTypes,
        SRC.reservedInstances,
        SRC.spot,
        SRC.spotNotices,
        SRC.freeTier,
        SRC.rdsWelcome,
        SRC.pricingCalculator,
        SRC.costExplorer,
        SRC.budgets,
        SRC.dataExports,
        SRC.consolidatedBilling,
        SRC.supportPlansJa,
        SRC.supportPlansGuide,
        SRC.supportPricing,
        SRC.domain4,
      ]}
      toc={[
        { id: "exam", title: "試験ガイドでの位置づけ" },
        { id: "options", title: "EC2 の買い方（購入オプション）" },
        { id: "savings-plans", title: "Savings Plans の種類" },
        { id: "free-tier", title: "無料利用枠のしくみ" },
        { id: "tools", title: "コストを見積もる・見る・守る道具" },
        { id: "support", title: "サポートプランの違い" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 クラウドプラクティショナー（CLF-C02）の分野4「請求、料金、サポート」は、配点は 12% と小さめですが、
        似た名前の買い方や道具を区別できるかがはっきり問われる分野です。この記事では、EC2 の買い方（オンデマンド・Savings Plans・
        リザーブドインスタンス・スポット）、無料利用枠、コスト管理の道具、今のサポートプランの違いを、AWS の公式の資料をもとにまとめます。
      </p>

      <ArticleSection id="exam" title="試験ガイドでの位置づけ">
        <p>分野4には、次の3つのタスクがあります（試験ガイドをもとに要約）。</p>
        <Bullets
          items={[
            "4.1 料金のモデルを比べる：コンピューティングの購入オプション（オンデマンド・リザーブドインスタンス・スポット・Savings Plans・専有ホスト・ハードウェア専有インスタンス・キャパシティーの予約など）の使い分け、データ転送とストレージの料金",
            "4.2 請求・予算・コスト管理の道具を知る：AWS Budgets・AWS Cost Explorer・AWS 料金見積りツール、AWS Organizations の一括請求、コスト配分タグと請求レポート",
            "4.3 技術の情報源とサポートを知る：サポートプラン、AWS Trusted Advisor・AWS Health Dashboard、AWS re:Post などの情報源、AWS パートナー",
          ]}
        />
        <p>
          分野ごとの全体は「
          <Link href="/articles/clf-domains" className={LINK}>
            CLF-C02 の出題範囲
          </Link>
          」をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="options" title="EC2 の買い方（購入オプション）">
        <p>
          同じ EC2 のインスタンスでも、買い方によって料金が大きく変わります。「どれだけ長く・どれだけ安定して使うか」「止まっても困らないか」で選びます。
        </p>
        <ArticleTable
          caption="EC2 のおもな購入オプション（公式の資料から）"
          head={["買い方", "しくみ", "割引の目安（オンデマンドと比べて）", "向いている使い方"]}
          rows={[
            ["オンデマンド", "使った分だけ、時間単位または秒単位で払う。前払いや長い期間の約束はいらない", "割引なし（基準の料金）", "期間が読めない、短い、試しに使う"],
            [
              "Savings Plans",
              "1年または3年のあいだ、1時間あたりの利用額（USD）を約束する",
              "最大 72%",
              "長く安定して使う。インスタンスの種類やリージョンを変える可能性がある",
            ],
            [
              "リザーブドインスタンス",
              "1年または3年、決まったインスタンスの構成（タイプ・リージョンなど）を約束する。実際のインスタンスではなく、請求の割引",
              "大きな割引（3年のほうが割引が大きい）",
              "構成を変えずに長く使う",
            ],
            [
              "スポットインスタンス",
              "AWS の使われていない EC2 の容量を使う。EC2 が容量を必要とすると中断される",
              "最大 90%",
              "中断されても困らない、状態を持たない・障害に強い・時間に融通がきく処理",
            ],
            ["専有ホスト", "1台の物理サーバーを、まるごと自分専用にする。オンデマンド（時間単位）か Savings Plans で買う", "—", "物理サーバー単位の管理が必要なとき"],
            ["オンデマンドキャパシティ予約", "決まったアベイラビリティーゾーンに、使う容量を確保しておく", "—", "必要なときに確実に起動したい"],
          ]}
        />
        <p>覚えておきたい細かい点は次のとおりです。</p>
        <Bullets
          items={[
            "EC2 の利用は1秒単位で請求され、最低は60秒です（Amazon Linux・Windows など対象の OS。すべての購入オプションに当てはまる）。",
            "リザーブドインスタンスの払い方は、全額前払い・一部前払い・前払いなしの3つです。ふつうは、前払いが多いほど安くなります。",
            "リザーブドインスタンスは、買ったあとに取り消せません。スタンダードは割引が大きく、コンバーティブルは割引が小さい代わりに、別の構成のものと交換できます。期間が終わると、自動では更新されずオンデマンドの料金にもどります。",
            "スポットインスタンスが中断されるときは、2分前に中断の通知が出ます（休止を選んだときは、すぐ休止が始まるので2分前の警告はない）。",
            "Amazon EC2 のユーザーガイドは、リザーブドインスタンスより Savings Plans をすすめています。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="savings-plans" title="Savings Plans の種類">
        <p>Savings Plans には4つの種類があります。柔軟さと割引の大きさは、かね合いの関係にあります。</p>
        <ArticleTable
          caption="Savings Plans の4つの種類（Savings Plans ユーザーガイドから）"
          head={["種類", "割引", "当てはまるもの・柔軟さ"]}
          rows={[
            [
              "Compute Savings Plans",
              "最大 66%",
              "EC2 のインスタンス（ファミリー・サイズ・リージョン・OS・テナンシーを問わない）と、AWS Fargate・AWS Lambda。いちばん柔軟",
            ],
            ["EC2 Instance Savings Plans", "最大 72%", "選んだリージョンの、決まったインスタンスファミリー（その中ならサイズ・OS・テナンシーを変えられる）"],
            ["Database Savings Plans", "最大 35%", "Aurora・RDS・DynamoDB・ElastiCache などのデータベースのサービス"],
            ["SageMaker AI Savings Plans", "最大 64%", "Amazon SageMaker AI のインスタンス"],
          ]}
        />
        <p>
          どの種類も、約束の中身は買ったあとに変えられません。どれだけ約束すればよいかは、AWS Cost Explorer の Savings Plans のおすすめで確かめられます。
        </p>
      </ArticleSection>

      <ArticleSection id="free-tier" title="無料利用枠のしくみ">
        <p>
          AWS の無料利用枠は、2025年7月に今のしくみになりました。古い資料にある「12か月無料」は、2025年7月17日より前に無料利用枠を使い始めた人のしくみです（Amazon RDS ユーザーガイドの無料利用枠の説明から）。
          今のしくみは次のとおりです（AWS Billing ユーザーガイドから）。
        </p>
        <Bullets
          items={[
            "アカウントを作るときに、無料アカウントプランか有料アカウントプランかを選ぶ。",
            "新しく AWS を使う人は、プランにかかわらず 100 USD のクレジットを受け取り、決まった活動をすると、さらに最大 100 USD のクレジットがもらえる。",
            "無料アカウントプランは、6か月たつか、クレジットを使い切るかの早いほうで終わる。そのあいだは、有料プランに上げないかぎり料金はかからない（一部のサービスは使えない）。",
            "30 を超えるサービスに、毎月の上限までずっと無料で使える「常に無料」の枠がある。",
            "有料プランでは、一部のサービスを短い期間だけ無料で試せる（そのサービスを使い始めたときから数える）。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="tools" title="コストを見積もる・見る・守る道具">
        <p>名前が似ていて混同しやすいところです。「いつ使う道具か」で区別すると覚えやすくなります。</p>
        <ArticleTable
          caption="コスト管理のおもな道具"
          head={["道具", "いつ使う", "できること"]}
          rows={[
            [
              "AWS 料金見積りツール（AWS Pricing Calculator）",
              "使う前",
              "使うサービスと設定から、前払い・月ごと・年ごとの費用を見積もる。無料で、AWS を使ったことがなくても使える。税は含まない",
            ],
            [
              "AWS Cost Explorer",
              "使ったあと",
              "コストと使用量をグラフや表で見て分析する。過去 13 か月分まで見られ、この先 18 か月分を予測する。リザーブドインスタンスなどのおすすめも出る",
            ],
            [
              "AWS Budgets",
              "使っているあいだ",
              "コスト・使用量・リザーブドインスタンスや Savings Plans の使用率とカバー率に予算を決め、実際の額や予測が決めた値をこえたら、メールや Amazon SNS で知らせる。IAM のポリシーを当てるなどのアクションも設定できる",
            ],
            [
              "AWS Data Exports の CUR 2.0（Cost and Usage Report 2.0）",
              "くわしく分析したいとき",
              "いちばん細かいコストと使用量のデータを、くり返し Amazon S3 に書き出す。試験ガイドでは「AWS Cost and Usage Report」の名前で出てくる",
            ],
            [
              "AWS Organizations の一括請求",
              "アカウントが複数あるとき",
              "管理アカウントが、メンバーアカウントの分もまとめて1つの請求で払う。使用量を合算するので、ボリュームディスカウントやリザーブドインスタンス・Savings Plans の割引を分け合える。追加の料金はかからない",
            ],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="support" title="サポートプランの違い">
        <p>
          今の AWS のサポートプランは、ベーシック・Business Support+・Enterprise Support・Unified Operations の4つです。
          CLF-C02 の日本語の試験ガイドでは、「ベーシックサポート」「AWS ビジネスサポート+」「AWS エンタープライズサポート」「AWS Unified Operations」と書かれています。
        </p>
        <ArticleTable
          caption="AWS のサポートプランの比べ方（2026年12月3日に AWS のサポートのページとユーザーガイドで確認）"
          head={["プラン", "料金", "いちばん急ぐときの最初の応答", "おもな特徴"]}
          rows={[
            [
              "ベーシック",
              "すべてのお客様に無料で付く",
              "技術的な問い合わせ（ケース）は含まれない",
              "アカウントと請求の質問への1対1の回答、サービスのクォータの引き上げ、フォーラムやドキュメント、AWS re:Post、Trusted Advisor のコアチェック、AWS Health",
            ],
            [
              "Business Support+",
              "1アカウントあたり月 29 USD から",
              "ビジネスに重大なシステムの停止で 30 分未満",
              "24時間365日、電話・ウェブ・チャットでクラウドサポートエンジニアに相談できる。生成 AI による回答、Trusted Advisor のすべてのチェック。本番で使うときの最小のおすすめのプラン",
            ],
            [
              "Enterprise Support",
              "月 5,000 USD から",
              "ビジネスに重大なシステムの停止で 15 分未満",
              "Business Support+ の内容に加えて、担当のテクニカルアカウントマネージャー（TAM）、AWS Security Incident Response、Trusted Advisor Priority",
            ],
            [
              "Unified Operations",
              "月 50,000 USD から",
              "ミッションクリティカルなシステムの停止で 5 分未満（インシデント管理エンジニアから）",
              "担当の TAM とドメインスペシャリストエンジニア、24時間365日のワークロードの監視、アーキテクチャの助言など。ミッションクリティカルなワークロード向け",
            ],
          ]}
        />
        <Bullets
          items={[
            "有料の3つのプランでは、ほかの重大度の応答時間は同じです（本番システムの停止は1時間未満、本番システムの障害は4時間未満、システムの障害は12時間未満、一般的な質問は24時間未満）。AWS は、これらの時間内に応答するよう最善を尽くす、と書いています。",
            "料金は「下限の額」か「AWS の月の利用料に応じた割合」の大きいほうです。割合の段階はサポートの料金のページで確かめられます。",
            "古い資料に出てくる Developer Support と Business Support は 2027年1月1日に終わります（それまでに Business Support+ へ移れる）。Enterprise On-Ramp も同じ日に終わり、2026年のあいだに Enterprise Support へ順に移されます。",
          ]}
        />
        <p>
          「TAM が付くのはどのプランからか」「いちばん急ぐときの応答時間は何分か」のように、プランどうしの違いが問われやすいところです。
          古い名前のプランと混ざらないよう、今の4つで覚えておくと安心です。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>料金の買い方・道具・サポートプランは、分野4の練習と模擬試験で、用語の区別として出てきます。</p>
        <ArticleCta title="分野4を練習する" href="/sets/clf-p4-01" label="分野4の練習 第1回を解く（登録なし）">
          「請求、料金、サポート」から{SPEC.practice.total}問を、時間の制限なしで解けます。全問に解説つきです。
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
