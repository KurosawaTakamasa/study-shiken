/*
  ================================================================
  /articles/saa-iam-policy：SAA の IAM ポリシーの読み方（JSON の要素・評価の順序・SCP と境界）（2026-12-03）
  ================================================================
  分野1（セキュアなアーキテクチャの設計）のテーマ別の記事です。IAM ポリシーの JSON を読んで
  「この要求は許可されるか」を判断する練習を、記事の中で1つずつ行います。

  ■ 出典の扱い
    ポリシーの要素の意味・評価のしくみ・SCP とアクセス許可の境界の効き方・S3 の Resource の書き方は、
    AWS の公式の文書（IAM ユーザーガイド・AWS Organizations ユーザーガイド・Amazon S3 ユーザーガイド。英語版）を
    2026-12-03 に開いて確かめたことだけを書いています（src/lib/aws-sources.ts の iam〜・orgsScp・s3〜）。
    試験で何が問われるかは、試験ガイドの分野1のタスク 1.1 の項目（同じく domain1）に書かれていることだけを根拠にし、
    「読むときの型」は、このサイトからの提案だと分かるように書いています。

  ■ 例のポリシー
    例は記事のために考えたもので、./policies.ts にまとめています（画面には JSON.stringify で出すので、形のまちがいが起きない）。
    問題プール（content/questions/）の問題・正解・解説は使いません（記事はだれでも読めるので、解く前に正解が見えてしまうため）。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";
import type { ReactNode } from "react";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

import {
  POLICY_ALLOW_ALL_DENY_DELETE,
  POLICY_ALLOW_EVERYTHING,
  POLICY_BOUNDARY,
  POLICY_CROSS_ACCOUNT,
  POLICY_DENY_HTTP,
  POLICY_READ_REPORTS,
  POLICY_SOURCE_IP,
  type Policy,
  policyJson,
} from "./policies";

const SLUG = "saa-iam-policy";
export const metadata = articleMetadata(SLUG);

/** 試験の設定（このサイトの模擬試験の問題数と時間） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 本文の中の短いコード（要素の名前・アクションの名前など）の見た目 */
const CODE = "rounded bg-[#f3f6fb] px-1 font-mono text-[0.9em]";

/**
 * 文の中に出す短いコード（例：Effect、s3:GetObject）。
 *
 * @param props.children コードの文字
 */
function C({ children }: { children: ReactNode }) {
  return <code className={CODE}>{children}</code>;
}

/**
 * ポリシーの JSON を見せる枠。
 * JSON は字下げで構造を読むものなので、折り返さずに whitespace-pre（空白と改行をそのまま出す）で出し、
 * 幅が足りないときは、この枠の中だけ横にスクロールできるようにします（ページ全体が横に動かないように）。
 * 中身は JSX の中の文字として出します（dangerouslySetInnerHTML は使わない。文字は React が安全に表示する）。
 *
 * @param props.label 例の題（figcaption に出す。読み上げソフトにも伝わる）
 * @param props.policy 見せるポリシー
 */
function PolicyBlock({ label, policy }: { label: string; policy: Policy }) {
  return (
    // <figure> と <figcaption> ＝ 「この枠は図や例で、その題はこれです」と伝える HTML の要素
    <figure className="rounded-md border border-line bg-[#f3f6fb] p-4">
      <figcaption className="mb-2 text-sm font-bold">{label}</figcaption>
      {/* tabIndex={0} ＝ キーボードでもこの枠を選べるようにする（選んでから矢印キーで横にスクロールできる） */}
      <pre className="overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed" tabIndex={0}>
        <code>{policyJson(policy)}</code>
      </pre>
    </figure>
  );
}

/**
 * 練習の1問（問いと、開くと出る答え）。
 * <details> と <summary> ＝ クリックで開け閉めできる HTML の要素。先に自分で考えてから答えを開けるようにします。
 *
 * @param props.question 問い（どんな要求か）
 * @param props.answer 答え（許可か拒否か）
 * @param props.children 理由
 */
function Practice({ question, answer, children }: { question: ReactNode; answer: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-line p-3">
      <p className="font-bold">問い：{question}</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-navy underline underline-offset-4">答えを見る</summary>
        <p className="mt-2">
          <span className="font-bold">{answer}</span>。{children}
        </p>
      </details>
    </div>
  );
}

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "IAM ポリシーで、Allow と Deny の両方に当てはまる要求はどうなりますか？",
    answerText:
      "拒否されます。AWS は、要求に当てはまる明示的な Deny が1つでもあれば、ほかにどれだけ Allow があっても拒否します。これは ID ベースのポリシー・リソースベースのポリシー・SCP・アクセス許可の境界のどれに書かれた Deny でも同じです。",
  },
  {
    question: "どのポリシーにも書かれていない操作は、どうなりますか？",
    answerText:
      "拒否されます（暗黙的な拒否）。AWS は、ルートユーザーを除き、すべての要求を既定で拒否し、ポリシーで許可されたものだけを通します。",
  },
  {
    question: "SCP で Allow すれば、その操作ができるようになりますか？",
    answerText:
      "なりません。SCP は許可を与えず、メンバーアカウントの IAM ユーザーとロールが使える権限の上限を決めるだけです。実際に操作するには、ID ベースのポリシーなどで許可されている必要があります。アクセス許可の境界も同じで、それだけでは許可を与えません。",
  },
  {
    question: "同じアカウントの S3 バケットなら、バケットポリシーだけで読めるようになりますか？",
    answerText:
      "IAM のドキュメントでは、同じアカウントの中なら、多くのリソースは ID ベースのポリシーかリソースベースのポリシーのどちらかで許可されていればよいとされています。ただし、IAM ロールの信頼ポリシーと KMS のキーポリシーは例外で、そのポリシーの中でプリンシパルを明示的に許可する必要があります。ほかのサービスでも個別の決まりがある場合があります。また、ロールの ARN に許可したときは、アクセス許可の境界で許可されていない操作はできません。別のアカウントからのアクセスでは、両方のポリシーでの許可が必要です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.iamEvalLogic,
        SRC.iamEvalDenyAllow,
        SRC.iamCrossAccount,
        SRC.iamElements,
        SRC.iamCondition,
        SRC.iamConditionKeys,
        SRC.iamIdentityVsResource,
        SRC.iamBoundaries,
        SRC.orgsScp,
        SRC.s3PolicyActions,
        SRC.s3BucketPolicyExamples,
        SRC.domain1,
      ]}
      toc={[
        { id: "exam", title: "SAA-C03 で IAM ポリシーを読む力が要る理由" },
        { id: "elements", title: "ポリシーの JSON の要素" },
        { id: "types", title: "ID ベースのポリシーとリソースベースのポリシー" },
        { id: "evaluation", title: "評価の順序：明示的な Deny → Allow → 暗黙的な拒否" },
        { id: "practice", title: "練習：この要求は許可されるか" },
        { id: "scp-boundary", title: "SCP とアクセス許可の境界" },
        { id: "patterns", title: "読み取りの型（まとめ）" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS で「だれが・何に・何をしてよいか」を決めるのが IAM ポリシーです。ポリシーは JSON という形式の文で書かれていて、
        読み方の決まりと、複数のポリシーがあるときの「評価の順序」を知っていれば、ある要求が許可されるかどうかを自分で判断できます。
        この記事では、ポリシーの要素の意味と評価のしくみを AWS の公式の文書をもとに整理し、例のポリシーを使って「この要求は許可されるか」を1つずつ読んでいきます。
      </p>

      <ArticleSection id="exam" title="SAA-C03 で IAM ポリシーを読む力が要る理由">
        <p>
          SAA-C03 の分野1「セキュアなアーキテクチャの設計」（配点 30%）のタスク 1.1「AWS リソースへのセキュアなアクセスを設計する」には、
          試験ガイドに次のようなスキルが並んでいます。
        </p>
        <Bullets
          items={[
            "IAM ユーザー、グループ、ロール、ポリシーを含む柔軟な認可モデルを設計する",
            "ロールベースのアクセスコントロール戦略（AWS STS、ロールスイッチング、クロスアカウントアクセスなど）を設計する",
            "複数の AWS アカウントのセキュリティ戦略（AWS Control Tower、サービスコントロールポリシー（SCP）など）を設計する",
            "AWS のサービスに対するリソースポリシーの適切な使用を判断する",
          ]}
        />
        <p>
          知識の項目には「最小権限の原則」も挙がっています。どれも、ポリシーが何を許可し、何を拒否するかを読み取れることが前提になります。
          分野全体の内容は「
          <Link href="/articles/saa-domains" className={LINK}>
            SAA-C03 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="elements" title="ポリシーの JSON の要素">
        <p>まず、短いポリシーを1つ見てみます。あるロールに付ける、S3 のバケットの一部を読むだけのポリシーです。</p>
        <PolicyBlock label="例1：reports/ の下を読むだけの ID ベースのポリシー" policy={POLICY_READ_REPORTS} />
        <p>このポリシーに出てくる要素と、リソースベースのポリシーで使う Principal の意味は次のとおりです。</p>
        <ArticleTable
          caption="IAM ポリシーの主な要素"
          head={["要素", "意味", "読むときの注意"]}
          rows={[
            [
              "Version",
              "ポリシーの言語の版。今の版は 2012-10-17",
              <>
                ポリシーの「作った日」ではありません。<C>{"${aws:username}"}</C> のようなポリシー変数は、この版でないと使えません
              </>,
            ],
            ["Statement", "ポリシーの本体。1つ以上の文（ステートメント）の並び", "文ごとに、許可か拒否かを判断します"],
            ["Sid", "文に付ける名前（省略できる）", "評価の結果には影響しません"],
            [
              "Effect",
              <>
                <C>Allow</C>（許可）か <C>Deny</C>（明示的な拒否）
              </>,
              "必ず書く要素。大文字と小文字を区別します",
            ],
            [
              "Action",
              <>
                対象の操作。<C>s3:GetObject</C> のように「サービスの名前:操作の名前」で書く
              </>,
              <>
                <C>s3:*</C> のようにワイルドカード（<C>*</C>）で、まとめて指定できます
              </>,
            ],
            [
              "Resource",
              "対象のリソース。ARN（AWS のリソースの名前）で書く",
              <>
                <C>*</C> は、ARN の区切りの <C>/</C> もこえて当てはまります
              </>,
            ],
            ["Condition", "文が効く条件（省略できる）", "要求の中の情報（送信元の IP アドレス・HTTPS かどうかなど）と比べます"],
            [
              "Principal",
              "だれに対する文か（リソースベースのポリシーで使う）",
              "ID ベースのポリシーには書けません。ポリシーを付けた IAM ユーザーやロール自身が対象になるためです",
            ],
          ]}
        />
        <p>
          Condition には、もう1つ大事な決まりがあります。条件の演算子（<C>StringEquals</C>・<C>IpAddress</C> など）や条件キーが複数あるときは
          <span className="font-bold">すべて満たす（AND）</span>必要があり、1つのキーに値を複数書いたときは
          <span className="font-bold">どれか1つに合えばよい（OR）</span>と扱われます。また、要求の中に含まれていない条件キーは「一致しない」と扱われます。
        </p>
      </ArticleSection>

      <ArticleSection id="types" title="ID ベースのポリシーとリソースベースのポリシー">
        <ArticleTable
          caption="ID ベースのポリシーとリソースベースのポリシーの違い"
          head={["種類", "どこに付けるか", "Principal", "例"]}
          rows={[
            ["ID ベースのポリシー", "IAM ユーザー・グループ・ロール", "書かない（付けた先が対象）", "ロールに付ける「S3 のこのバケットを読める」ポリシー"],
            [
              "リソースベースのポリシー",
              "リソース（S3 バケット・SQS キュー・KMS キーなど）",
              "必ず書く（だれに許可・拒否するか）",
              "S3 のバケットポリシー、IAM ロールの信頼ポリシー",
            ],
          ]}
        />
        <p>
          ID ベースのポリシーは「この人（ロール）は何ができるか」、リソースベースのポリシーは「このリソースに、だれが何をできるか」を書きます。
          ID ベースのポリシーには管理ポリシー（独立したポリシーを付ける形）とインラインポリシーがありますが、リソースベースのポリシーはインライン
          （リソースに直接書く形）だけです。
        </p>
        <Bullets
          items={[
            <>
              <span className="font-bold">同じアカウントの中</span>
              では、ID ベースのポリシーとリソースベースのポリシーの許可を合わせたもの（和）が使える範囲になります。どちらかで許可されていれば、
              多くのリソースは使えます。ただし、どちらかに明示的な Deny があれば拒否されます。
            </>,
            <>
              <span className="font-bold">別のアカウントから</span>
              のアクセスでは、要求する側のアカウントの ID ベースのポリシーと、リソースがある側のリソースベースのポリシーの
              <span className="font-bold">両方</span>で許可されている必要があります。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="evaluation" title="評価の順序：明示的な Deny → Allow → 暗黙的な拒否">
        <p>AWS が要求を受け取ったときの判断は、次の3つの決まりにまとめられます。</p>
        <ArticleTable
          caption="ポリシーの評価の3つの決まり"
          head={["順番", "決まり", "結果"]}
          rows={[
            ["1. 明示的な Deny", "要求に当てはまる Deny の文が、どのポリシーかに1つでもあるか", "あれば、その時点で拒否（ほかの Allow は関係ない）"],
            ["2. Allow", "要求に当てはまる Allow の文があり、上限を決めるポリシー（SCP・境界など）もそれを認めているか", "認められていれば許可"],
            ["3. 暗黙的な拒否", "どこにも許可がない", "拒否（既定の動き）"],
          ]}
        />
        <p>
          AWS の文書では、ルートユーザーを除き、すべての要求は既定で拒否される（暗黙的な拒否）と説明されています。
          許可されるのは、ポリシーで明示的に Allow されたものだけで、明示的な Deny は明示的な Allow より強い、というのが基本です。
        </p>
        <p>もう少しくわしく見ると、AWS は1つのアカウントの中で、ポリシーの種類ごとに次の順に確かめます。</p>
        <ArticleTable
          caption="1つのアカウントの中での評価の流れ（IAM ユーザーガイドより）"
          head={["確かめる順", "見るもの", "ここで拒否になるとき"]}
          rows={[
            ["1", "当てはまるすべてのポリシーの Deny", "明示的な Deny が1つでもある"],
            ["2", "リソースコントロールポリシー（RCP。AWS Organizations）", "RCP で許可されていない"],
            ["3", "サービスコントロールポリシー（SCP。AWS Organizations）", "SCP で許可されていない"],
            ["4", "リソースベースのポリシー", "（ここで Allow があると、プリンシパルの種類によっては、この時点で許可になることがある）"],
            ["5", "ID ベースのポリシー", "どの文でも許可されていない（暗黙的な拒否）"],
            ["6", "アクセス許可の境界", "境界で許可されていない（暗黙的な拒否）"],
            ["7", "セッションポリシー", "セッションポリシーがあり、それで許可されていない"],
          ]}
        />
        <p>
          試験の問題を読むときは、まず「Deny の文で、この要求に当てはまるものはないか」を探し、なければ「Allow の文と、上限を決めるポリシーの両方で認められているか」を確かめる、
          という順番で読むと迷いにくくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="練習：この要求は許可されるか">
        <p>
          ここからは、例のポリシーを読んで、要求が許可されるかどうかを判断します。どの例も、特に書いていない限り、
          バケット <C>example-bucket</C> はアカウント 111122223333 のもので、要求するロールも同じアカウントにあり、
          ほかのポリシー（バケットポリシー・SCP・境界など）はない、という前提です。先に自分で考えてから、答えを開いてみてください。
        </p>

        <h3 className="font-bold">例1：Resource の範囲を読む</h3>
        <p>上で見た例1のポリシー（reports/ の下を読むだけ）が、ロールに付いています。</p>
        <PolicyBlock label="例1（再掲）" policy={POLICY_READ_REPORTS} />
        <Practice question={<>オブジェクト reports/2026-11.csv を GetObject で読む</>} answer="許可">
          Action の <C>s3:GetObject</C> と、Resource の <C>arn:aws:s3:::example-bucket/reports/*</C> の両方に当てはまります。
        </Practice>
        <Practice question={<>オブジェクト images/logo.png を GetObject で読む</>} answer="拒否（暗黙的な拒否）">
          操作は合っていますが、オブジェクトが reports/ の下にないので Resource に当てはまりません。ほかに許可がないので、既定の拒否になります。
        </Practice>
        <Practice question={<>バケットの中のオブジェクトの一覧を取る（ListObjectsV2。要る権限は s3:ListBucket）</>} answer="拒否（暗黙的な拒否）">
          Action に <C>s3:ListBucket</C> がありません。さらに、S3 では一覧を取るようなバケットの操作は Resource にバケットの ARN
          （<C>arn:aws:s3:::example-bucket</C>）を、オブジェクトの操作はオブジェクトの ARN（<C>…/example-bucket/*</C> など）を書く決まりです。
          一覧を許可したいなら、バケットの ARN を Resource にした文が別に要ります。
        </Practice>

        <h3 className="font-bold">例2：Allow と Deny が重なる</h3>
        <PolicyBlock label="例2：広く Allow して、削除だけを Deny する ID ベースのポリシー" policy={POLICY_ALLOW_ALL_DENY_DELETE} />
        <Practice question={<>オブジェクト tmp/a.txt を DeleteObject で消す</>} answer="拒否（明示的な Deny）">
          1つめの文の <C>s3:*</C> にも当てはまりますが、2つめの文の Deny にも当てはまります。明示的な Deny は Allow より強いので拒否です。
          たとえ別のポリシー（バケットポリシーなど）で削除を Allow しても、この Deny がある限り結果は変わりません。
        </Practice>
        <Practice question={<>オブジェクト tmp/a.txt を GetObject で読む</>} answer="許可">
          当てはまる Deny はなく、1つめの文の Allow に当てはまります。
        </Practice>

        <h3 className="font-bold">例3：Condition 付きの Deny（バケットポリシー）</h3>
        <p>
          バケットに次のバケットポリシーが付いていて、ロールには <C>example-bucket/*</C> への <C>s3:GetObject</C> を Allow する ID ベースのポリシーが付いています。
        </p>
        <PolicyBlock label="例3：HTTPS でない要求を拒否するバケットポリシー" policy={POLICY_DENY_HTTP} />
        <Practice question={<>HTTPS で GetObject を要求する</>} answer="許可">
          HTTPS の要求では <C>aws:SecureTransport</C> が true なので、Condition（false のとき）に合わず、この Deny の文は効きません。
          ID ベースのポリシーの Allow で許可されます。
        </Practice>
        <Practice question={<>HTTP（暗号化なし）で GetObject を要求する</>} answer="拒否（明示的な Deny）">
          <C>aws:SecureTransport</C> が false になり、Condition に合います。Principal が <C>*</C>（すべてのプリンシパル）なので、
          このロールにも Deny が効き、ID ベースのポリシーの Allow より優先されます。「Deny と Condition を組み合わせて、条件に合わない要求を止める」形は、
          バケットポリシーでよく使われます。
        </Practice>

        <h3 className="font-bold">例4：Condition の値が複数ある</h3>
        <PolicyBlock label="例4：送信元の IP アドレスの範囲を条件にした ID ベースのポリシー" policy={POLICY_SOURCE_IP} />
        <Practice question={<>送信元の IP アドレスが 198.51.100.7 の端末から GetObject を要求する</>} answer="許可">
          1つのキー（<C>aws:SourceIp</C>）に値が2つあるときは OR なので、どちらかの範囲に入っていれば条件に合います。198.51.100.7 は2つめの範囲に入ります。
        </Practice>
        <Practice question={<>送信元の IP アドレスが 192.0.2.10 の端末から GetObject を要求する</>} answer="拒否（暗黙的な拒否）">
          どちらの範囲にも入らないので、この Allow の文は効きません。ほかに許可がないので既定の拒否です。
        </Practice>
        <Practice question={<>VPC の中の EC2 インスタンスが、VPC エンドポイントを通って GetObject を要求する</>} answer="拒否（暗黙的な拒否）">
          VPC エンドポイントを通った要求には <C>aws:SourceIp</C> が含まれません。要求に含まれない条件キーは「一致しない」と扱われるので、
          この Allow の文は効きません。VPC の中からの要求を条件にするときは、<C>aws:SourceIp</C> ではなく VPC 用の条件キーを使います。
        </Practice>

        <h3 className="font-bold">例5：別のアカウントからのアクセス</h3>
        <p>
          アカウント 111122223333 のバケットに、次のバケットポリシーが付いています。要求するのは、別のアカウント 444455556666 のロール analytics-role です。
        </p>
        <PolicyBlock label="例5：別のアカウントのロールに読み取りを許すバケットポリシー" policy={POLICY_CROSS_ACCOUNT} />
        <Practice
          question={<>analytics-role に、example-bucket/* への s3:GetObject を Allow する ID ベースのポリシーが付いている。GetObject を要求する</>}
          answer="許可"
        >
          要求する側（444455556666）の ID ベースのポリシーと、リソースの側（111122223333）のバケットポリシーの両方で許可されています。
        </Practice>
        <Practice question={<>analytics-role には S3 を許可する ID ベースのポリシーが何もない。GetObject を要求する</>} answer="拒否">
          別のアカウントからのアクセスでは、両方のアカウントでの評価がどちらも許可である必要があります。バケットポリシーで許可されていても、
          要求する側のアカウントで許可がないので拒否です。
        </Practice>
        <Practice question={<>analytics-role の ID ベースのポリシーが、すべてのリソース（*）に s3:* を Allow している。PutObject でオブジェクトを置く</>} answer="拒否">
          要求する側では許可されていますが、バケットポリシーが許可しているのは <C>s3:GetObject</C> だけです。リソースの側で許可がないので拒否です。
        </Practice>
      </ArticleSection>

      <ArticleSection id="scp-boundary" title="SCP とアクセス許可の境界">
        <p>
          SCP（サービスコントロールポリシー）とアクセス許可の境界は、どちらも
          <span className="font-bold">許可を与えず、使える権限の上限を決める</span>しくみです。
          ここで Allow と書いてあっても、それだけでは何もできるようになりません。
        </p>
        <ArticleTable
          caption="SCP とアクセス許可の境界の比べ"
          head={["しくみ", "どこに設定するか", "効く相手", "効き方"]}
          rows={[
            [
              "SCP",
              "AWS Organizations の組織のルート・OU・アカウント（すべての機能を有効にした組織）",
              "メンバーアカウントの IAM ユーザーとロール（メンバーアカウントのルートユーザーも含む）。管理アカウントと、サービスにリンクされたロールには効かない",
              "上の階層の SCP すべてで許可されている操作だけを使える。ID ベースのポリシーの許可との共通部分になる",
            ],
            [
              "アクセス許可の境界",
              "IAM ユーザーまたはロール（管理ポリシーを境界として設定）",
              "境界を設定したユーザー・ロール",
              "ID ベースのポリシーと境界の両方で許可された操作だけを使える（共通部分）",
            ],
          ]}
        />
        <p>
          SCP・境界・ID ベースのポリシーがそろっているときは、3つすべてで許可された操作だけができます。どれかに明示的な Deny があれば拒否です。
          たとえば、ある OU の SCP で許可されていない操作は、そのアカウントの管理者がユーザーに全権限のポリシーを付けても使えません。
        </p>

        <h3 className="font-bold">例6：すべてを許可するポリシーと境界</h3>
        <p>あるロールに、次の2つが設定されています。</p>
        <PolicyBlock label="例6-a：ロールに付けた ID ベースのポリシー（すべてを許可）" policy={POLICY_ALLOW_EVERYTHING} />
        <PolicyBlock label="例6-b：同じロールに設定したアクセス許可の境界（S3 と CloudWatch だけ）" policy={POLICY_BOUNDARY} />
        <Practice question={<>DynamoDB のテーブルに PutItem で項目を書く</>} answer="拒否（暗黙的な拒否）">
          ID ベースのポリシーでは許可されていますが、境界で許可されていません。使えるのは両方の共通部分（S3 と CloudWatch の操作）だけです。
        </Practice>
        <Practice question={<>S3 のオブジェクトを GetObject で読む</>} answer="許可">
          ID ベースのポリシーと境界の両方で許可されています（ほかに Deny や SCP の制限がない前提）。
        </Practice>
        <p>
          境界は、開発者にロールを作る権限を渡すときに「作るロールの権限は、この範囲をこえない」と決めておく使い方ができます。
          一方、SCP は組織の中の複数のアカウントにまとめて上限を決めるしくみです。「1つのアカウントの中の特定のユーザー・ロールの上限」なら境界、
          「組織のアカウント全体の上限」なら SCP、と覚えておくと区別しやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="patterns" title="読み取りの型（まとめ）">
        <p>ここまでの決まりをもとに、ポリシーの問題を読むときの順番を、このサイトから提案します。</p>
        <Bullets
          items={[
            "どのポリシーが関係するかを並べる（ID ベース・リソースベース・SCP・境界。同じアカウントか、別のアカウントか）",
            "要求の Action と Resource に当てはまる Deny の文を探す。Condition があれば、要求がその条件に合うかも確かめる。当てはまれば拒否",
            "Allow の文を探す。Action・Resource・Condition のすべてに当てはまるかを確かめる（S3 はバケットの ARN とオブジェクトの ARN の違いに注意）",
            "SCP・境界がある場合は、その中でも許可されているかを確かめる（それ自体は許可を与えない）",
            "別のアカウントからなら、両方のアカウントで許可されているかを確かめる",
            "どこにも許可がなければ、暗黙的な拒否",
          ]}
        />
        <ArticleCta title="分野1の問題で確かめる" href="/sets/saa-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          IAM・複数アカウントの管理・データの保護を扱う「セキュアなアーキテクチャの設計」の練習です。時間の制限なしで、1問ごとに解説を読みながら進められます。
        </ArticleCta>
        <ArticleCta title="本番と同じ形で力を試す" href="/sets/saa-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ {SPEC.mock.total}問・{SPEC.mock.minutes}分で、4つの分野から出題します。結果の画面で、分野1の正答率も確かめられます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
