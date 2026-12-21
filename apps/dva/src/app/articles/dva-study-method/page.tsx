/*
  ================================================================
  /articles/dva-study-method：AWS DVA の勉強の進め方（コード・設定・ログを読む問題への慣れ方と、練習の順番）（2026-12-21 の DVA-5）
  ================================================================
  試験の事実（対象者・出題の形・分野・範囲の外のタスク）は、AWS の試験ガイド（src/lib/aws-sources.ts。2026-12-21 に確かめた）に
  書かれていることだけを書く。問題の読み方と勉強の順番は「このサイトからの提案」で、AWS の公式の案内ではないと分かるように書く。
  読み方の例は、記事のために考えた短い場面だけを使い、問題プール（content/questions/）の問題・正解・解説は使わない
  （記事はだれでも読めるので、解く前に正解が見えてしまうため）。
  SAA の同じ記事（apps/saa/src/app/articles/saa-study-method/page.tsx）と同じ組み立てにしている。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "dva-study-method";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 試験の設定（このサイトの模擬試験・練習の問題数と時間） */
const SPEC = specOf(SITE);

/** よくある質問 */
const FAQ: FaqItem[] = [
  {
    question: "プログラミングの経験が少なくても、DVA-C03 を受けられますか？",
    answerText:
      "受けられます。試験ガイドは、AWS でのアプリの開発と保守の実務が1年以上あり、高水準のプログラミング言語を1つ以上使える人を受験の対象として想定していますが、受験の条件ではありません。経験が少ない場合は、Lambda の関数を1つ作って動かすなど、小さく手を動かしながら進めるのがおすすめです。",
  },
  {
    question: "SAA と DVA は、どちらを先に受けるとよいですか？",
    answerText:
      "どちらからでも受けられます。SAA はサービスを組み合わせる「設計」、DVA はコードを書いて動かす「開発」の目線の試験です。Lambda・DynamoDB・API Gateway・IAM など重なるサービスも多いので、ふだんの仕事に近いほうから受けると勉強しやすくなります。",
  },
  {
    question: "このサイトはどの順番で使うとよいですか？",
    answerText:
      "分野別の練習（1回10問・時間の制限なし）で分野ごとに解説を読みながら解き、間違えた問題を1問ずつのモードで解き直し、仕上げに本番と同じ65問・130分の模擬試験で時間の配分を確かめる順番がおすすめです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.inScope, SRC.outOfScope, SRC.certJa]}
      toc={[
        { id: "feature", title: "DVA-C03 の問題の特徴" },
        { id: "read", title: "コード・設定・ログの読み方" },
        { id: "hands-on", title: "手を動かして覚える" },
        { id: "steps", title: "このサイトでの勉強の進め方" },
        { id: "tips", title: "つまずきやすいところ" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 デベロッパー アソシエイト（DVA-C03）は、「コードを書いて、AWS の上で動かし、直す人」の目線の試験です。
        サービスの名前を知っているかより、「このエラーが出たら、どこを直すか」「この設定で何が起きるか」が問われます。
        この記事では、問題の読み方と、このサイトの模擬試験・分野別の練習・1問ずつのモードを使った勉強の進め方を提案します。
      </p>

      <ArticleSection id="feature" title="DVA-C03 の問題の特徴">
        <p>
          試験ガイドによると、受験の対象として想定されているのは、AWS のサービスを使ったアプリの開発と保守の実務が1年以上あり、
          高水準のプログラミング言語を1つ以上使える人です。AWS の API・CLI・SDK でアプリを作ることや、CI/CD でデプロイすること、
          AI の道具やサービスを使うことも、できることとして挙げられています。
        </p>
        <p>
          一方で、システム全体の設計・CI/CD のパイプラインの設計・サーバーの管理などは範囲の外です。
          そのため問題は「すでにある作りの中で、開発者として何をするか」を問う形になりやすく、
          コードの一部・設定の一部（テンプレートやポリシー）・エラーのメッセージやログを読ませる問題がよく出ます。
        </p>
      </ArticleSection>

      <ArticleSection id="read" title="コード・設定・ログの読み方">
        <p>このサイトでは、次の順番で読むことをおすすめしています（AWS の公式の案内ではなく、このサイトからの提案です）。</p>
        <Bullets
          items={[
            "1. 何が起きているかを1行にする：「どのサービスで・何をしたら・どうなった」の形に言いかえる",
            "2. 手がかりの言葉に印を付ける：エラーの名前、「ときどき」「急に増えたとき」などの起きかた、「コードを変えずに」などの条件",
            "3. どの層の問題かを決める：権限（IAM）・設定（タイムアウトやメモリ）・上限（スロットリング）・コードの書き方、のどれか",
            "4. その層を直す選択肢を選ぶ：別の層を直す選択肢は、動いても問題の答えになりにくい",
          ]}
        />
        <ArticleTable
          caption="問題文の手がかりと、まず疑うところ（このサイトのまとめ）"
          head={["手がかり", "まず疑うところ", "考える向きの例"]}
          rows={[
            ["AccessDenied・権限がない", "IAM", "呼び出す側のロールのポリシー、リソースの側のポリシー、KMS の鍵のポリシー"],
            ["ThrottlingException・ときどき失敗", "上限・スロットリング", "バックオフ（待つ時間を少しずつのばす）つきの再試行、上限の見直し、キューで受けて流す量をならす"],
            ["タイムアウト・時間がかかる", "設定・つなぎ方", "関数のタイムアウトとメモリ、呼び出し先までの道（VPC）、同期を非同期に変える"],
            ["遅い・同じデータを何度も読む", "キャッシュ", "ElastiCache・DAX・CloudFront で、近くに置いて読む"],
            ["どこで遅いか分からない", "観測", "X-Ray のトレースでサービスのつなぎ目を見る、CloudWatch のログとメトリクス"],
            ["秘密の値をコードに書いている", "設定の置き場所", "Secrets Manager・Parameter Store から読む、環境変数を暗号化する"],
          ]}
        />
        <p>
          たとえば「アプリが DynamoDB に書き込むと、混む時間だけときどき失敗する」という場面なら、手がかりは「混む時間だけ」「ときどき」です。
          権限の問題なら毎回失敗するはずなので、権限を直す選択肢は外れ、上限とスロットリングを疑います。
        </p>
      </ArticleSection>

      <ArticleSection id="hands-on" title="手を動かして覚える">
        <p>
          開発の試験なので、一度でも自分で動かしたことがあると、問題文の場面が思い浮かびやすくなります。
          次のような小さな練習がおすすめです（費用がかかるサービスもあるので、終わったら消してください）。
        </p>
        <Bullets
          items={[
            "Lambda の関数を作り、API Gateway から呼ぶ。わざとタイムアウトを短くして、CloudWatch Logs のエラーを見る",
            "DynamoDB のテーブルを作り、SDK から書き込む・クエリする。キーの決め方を変えて、何が引けるかを比べる",
            "SAM か CloudFormation のテンプレートで、関数とテーブルをまとめてデプロイし直す",
            "IAM のポリシーから1つの許可を外して、どんなエラーになるかを確かめる",
          ]}
        />
        <p>
          サービスごとの要点は、「
          <Link href="/articles/dva-lambda" className={LINK}>
            Lambda の要点
          </Link>
          」「
          <Link href="/articles/dva-dynamodb" className={LINK}>
            DynamoDB の要点
          </Link>
          」「
          <Link href="/articles/dva-deployment" className={LINK}>
            デプロイの方式
          </Link>
          」の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="steps" title="このサイトでの勉強の進め方">
        <p>このサイトの3つの出題モードを、次の順番で使うのがおすすめです。どれも無料で、全問に解説があります。</p>
        <ArticleTable
          caption="勉強の進め方（このサイトの提案）"
          head={["段階", "使うモード", "ねらい"]}
          rows={[
            [
              "1. 分野ごとに固める",
              <Link key="p" href="/practice" className={LINK}>
                分野別の練習（1回{SPEC.practice.total}問・時間の制限なし）
              </Link>,
              "1つの分野にしぼって解き、1問ごとに解説で「なぜそこを直すのか」を確かめる。配点の大きい分野1・分野2から始めるとよい",
            ],
            [
              "2. 間違いをつぶす",
              <Link key="s" href="/single?order=wrong" className={LINK}>
                1問ずつ（間違えた問題を解き直す）
              </Link>,
              "間違えた問題だけをくり返し解き、選んだ理由を言えるようにする（ログインして使う。登録は無料）",
            ],
            [
              "3. 本番の形で確かめる",
              <Link key="m" href="/mock" className={LINK}>
                模擬試験（{SPEC.mock.total}問・{SPEC.mock.minutes}分）
              </Link>,
              "時間の配分と、コードやログを読み続ける体力を確かめる。結果の画面の分野別の正答率から、1. に戻る分野を決める",
            ],
          ]}
        />
        <p>
          模擬試験の第1回と、各分野の練習の第1回は、登録しなくても解けます。分野ごとの範囲は「
          <Link href="/articles/dva-domains" className={LINK}>
            DVA-C03 の出題範囲
          </Link>
          」の記事にまとめています。
        </p>
        <ArticleCta title="まず分野1から解いてみる" href="/sets/dva-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          いちばん配点の大きい「AWS のサービスによる開発」から{SPEC.practice.total}問。時間の制限なしで、解説を読みながら進められます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="tips" title="つまずきやすいところ">
        <Bullets
          items={[
            "エラーの名前を読み飛ばす：エラーの名前は、どの層の問題かを教えてくれるいちばんの手がかり",
            "設計の答えを選ぶ：DVA では、作りを大きく変える選択肢より、コードや設定を直す選択肢が答えになりやすい",
            "AI の範囲を広げすぎる：基盤モデルの選び方やプロンプトの設計は範囲の外。AI のサービスを安全に組み込むことと、AI の道具を開発に使うことに集中する",
            "古い情報で覚える：AWS のサービスは、名前や提供の状況が変わることがある。受験の前に、AWS の公式のページで今の案内を確かめる",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
