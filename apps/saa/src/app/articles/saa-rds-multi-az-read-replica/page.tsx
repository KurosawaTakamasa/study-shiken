/*
  ================================================================
  /articles/saa-rds-multi-az-read-replica：SAA の RDS マルチ AZ とリードレプリカの違い（Aurora・Aurora Global Database も）（2026-12-07）
  ================================================================
  分野2（レジリエントなアーキテクチャの設計）と分野3（高パフォーマンスなアーキテクチャの設計）にまたがる、テーマ別の記事です。
  SAA-C03 でよく出る「可用性を上げたい」のか「読み取りを増やしたい」のか、「別のリージョンへの備え」なのかで、
  データベースの構成を選び分ける考え方をまとめます。

  ■ 出典の扱い
    同期・非同期・半同期のレプリケーション、スタンバイが読み取りに使えるか、Aurora レプリカの数（最大15）とレプリカの遅れ（ふつう 100 ミリ秒よりずっと小さい）、
    Aurora Global Database のセカンダリのリージョンの数（最大10）と遅れ（ふつう1秒未満）は、2026-12-07 に Amazon RDS・Aurora のユーザーガイド（英語版）を
    開いて確かめたことだけを書いています（src/lib/aws-sources.ts の rds〜・aurora〜）。
    フェイルオーバーにかかる時間・エンジンごとのリードレプリカの数の上限は、開いたページに書かれていなかったので、数字を書きません。

  ■ 問題プールとの関係
    問題プール（content/questions/）の問題・正解・解説は使いません（記事はだれでも読めるので、解く前に正解が見えてしまうため）。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED_1207, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "saa-rds-multi-az-read-replica";
export const metadata = articleMetadata(SLUG);

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "RDS のマルチ AZ のスタンバイに、読み取りの問い合わせを送れますか？",
    answerText:
      "マルチ AZ の DB インスタンス配置（スタンバイが1つの形）では、送れません。スタンバイは、障害のときに切り替える先として待っているだけです。AWS のユーザーガイドも、この形は読み取りを増やすためのしくみではないと書いています。読み取りも分けたいときは、リードレプリカか、読み取りに使えるスタンバイを2つ持つマルチ AZ の DB クラスター配置を使います。",
  },
  {
    question: "リードレプリカは、障害への備えにも使えますか？",
    answerText:
      "使えます。リードレプリカを、独立した DB インスタンスに昇格させることができ、AWS のユーザーガイドも災害への備えの使い方として挙げています。ただし、レプリケーションが非同期なので、昇格させたときに、まだ届いていなかった直前の変更が失われることがあります。自動で切り替えたいときは、マルチ AZ を使います。",
  },
  {
    question: "Aurora レプリカと RDS のリードレプリカは、何が違いますか？",
    answerText:
      "Aurora では、書き込みのインスタンスと Aurora レプリカが、同じクラスターのストレージ（クラスターボリューム）を共有します。そのため、レプリカの遅れはふつう 100 ミリ秒よりずっと小さく、1つのクラスターに最大15の Aurora レプリカを置けます。Aurora レプリカは読み取りに使えるうえ、障害のときに切り替える先にもなります。",
  },
  {
    question: "別のリージョンでの災害に備えるには、どうしますか？",
    answerText:
      "Aurora なら Aurora Global Database が使えます。1つのプライマリのクラスターに、別のリージョンのセカンダリのクラスターを最大10まで付けられ、遅れはふつう1秒未満です。セカンダリは読み取りに使え、プライマリのリージョンで障害が起きたら、セカンダリへフェイルオーバーできます。RDS では、別のリージョンにリードレプリカを作る方法もあります。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED_1207}
      sources={[
        SRC.rdsMultiAz,
        SRC.rdsMultiAzInstance,
        SRC.rdsMultiAzCluster,
        SRC.rdsReadReplicas,
        SRC.auroraReplication,
        SRC.auroraGlobal,
        SRC.domain2,
        SRC.domain3,
      ]}
      toc={[
        { id: "purpose", title: "まず「何のため」かを分ける" },
        { id: "compare", title: "マルチ AZ とリードレプリカの比べ方" },
        { id: "cluster", title: "マルチ AZ の DB クラスター配置" },
        { id: "aurora", title: "Aurora のレプリカ" },
        { id: "global", title: "別のリージョンへの備え（Aurora Global Database）" },
        { id: "signals", title: "問題文の合図の言葉" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Amazon RDS には、データベースのコピーを別の場所に置くしくみが、マルチ AZ とリードレプリカの2つあります。どちらも「コピーを作る」点は同じですが、
        目的が違います。AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）では、この2つと、Aurora のレプリカ・Aurora Global Database を
        要件に合わせて選び分ける問題がよく出ます。この記事では、Amazon RDS と Aurora のユーザーガイドをもとに、違いをまとめます。
      </p>

      <ArticleSection id="purpose" title="まず「何のため」かを分ける">
        <p>問題文の要件は、たいてい次の3つのどれかです。</p>
        <ArticleTable
          caption="要件と、まず考える構成"
          head={["要件", "まず考える構成", "試験ガイドの分野"]}
          rows={[
            ["1つの AZ が止まっても、データベースを使い続けたい（可用性）", "マルチ AZ", "分野2（レジリエント）"],
            ["読み取りの問い合わせが多く、書き込みのインスタンスが重い（読み取りの性能）", "リードレプリカ・Aurora レプリカ", "分野3（高パフォーマンス）"],
            ["リージョン全体の災害に備えたい（災害対策）", "Aurora Global Database・別のリージョンのリードレプリカ", "分野2（レジリエント）"],
          ]}
        />
        <p>
          分野の全体は「
          <Link href="/articles/saa-domains" className={LINK}>
            SAA-C03 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="compare" title="マルチ AZ とリードレプリカの比べ方">
        <ArticleTable
          caption="マルチ AZ の DB インスタンス配置と、リードレプリカ（Amazon RDS ユーザーガイドから）"
          head={["比べる点", "マルチ AZ（DB インスタンス配置）", "リードレプリカ"]}
          rows={[
            ["目的", "障害への備え（可用性）。読み取りを増やすためのものではない", "読み取りを分けて、書き込みのインスタンスの負荷を減らす"],
            ["コピーの作り方", "別の AZ のスタンバイへ、同期でレプリケーション", "非同期でレプリケーション"],
            ["読み取りに使えるか", "使えない（スタンバイは待っているだけ）", "使える"],
            ["障害のとき", "RDS が自動でスタンバイに切り替える", "自動では切り替わらない。手で独立した DB インスタンスに昇格させる"],
            ["置ける場所", "同じリージョンの別の AZ", "同じリージョン・別のリージョン（エンジンによる）"],
            ["気をつけること", "同期なので、1つの AZ だけの場合より書き込みの遅れが大きくなることがある", "非同期なので、元の DB より少し古いデータを読むことがある"],
          ]}
        />
        <p>
          いちばん大事なのは、<strong>マルチ AZ（DB インスタンス配置）のスタンバイは、読み取りに使えない</strong>ことです。
          「読み取りが遅いので、マルチ AZ にする」という選択肢は、目的に合いません。反対に、「AZ の障害に自動で備えたい」のにリードレプリカだけを選ぶのも、
          自動では切り替わらないので不十分です。両方が必要なら、両方を組み合わせます（スタンバイを持つ DB インスタンスにも、リードレプリカを作れます）。
        </p>
        <p>
          なお、RDS はリードレプリカの自動スケーリングに対応していません。読み取りの量に合わせてレプリカの数を自動で増やしたいときは、Aurora（Aurora Auto Scaling）を考えます。
        </p>
      </ArticleSection>

      <ArticleSection id="cluster" title="マルチ AZ の DB クラスター配置">
        <p>
          RDS のマルチ AZ には、もう1つの形「マルチ AZ の DB クラスター配置」もあります。これは、同じリージョンの3つの AZ に、書き込みのインスタンス1つと、
          読み取りのインスタンス2つを置く形です。
        </p>
        <Bullets
          items={[
            <>
              <strong>半同期のレプリケーション</strong>：変更を確定させるのに、読み取りのインスタンスの少なくとも1つからの受け取りの返事を待ちます。
            </>,
            <>
              <strong>読み取りのインスタンスは、読み取りにも、切り替える先にも使える</strong>：DB インスタンス配置のスタンバイと違い、ふだんから読み取りの問い合わせを受けられます。
            </>,
            <>
              <strong>書き込みの遅れ</strong>：AWS のユーザーガイドは、DB インスタンス配置より書き込みの遅れが小さいと説明しています。
            </>,
          ]}
        />
        <p>名前が似ていますが、Aurora の DB クラスターとは別のものです。</p>
      </ArticleSection>

      <ArticleSection id="aurora" title="Aurora のレプリカ">
        <p>
          Amazon Aurora では、書き込みのインスタンスと Aurora レプリカが、同じクラスターのストレージ（クラスターボリューム）を共有します。
          ストレージ自体が複数のコピーで作られているので、RDS のリードレプリカのように、インスタンスごとにデータを送り直す必要がありません。
        </p>
        <Bullets
          items={[
            <>
              <strong>数</strong>：1つの Aurora の DB クラスターに、Aurora レプリカを最大15まで置けます。
            </>,
            <>
              <strong>遅れ</strong>：書き込みからレプリカに届くまでの遅れは、ふつう 100 ミリ秒よりずっと小さいとされています（書き込みの量で変わります）。
            </>,
            <>
              <strong>読み取りと切り替えの両方</strong>：Aurora レプリカは読み取りに使え、書き込みのインスタンスに障害が起きたときに切り替える先にもなります
              （切り替えの間は、短い時間、書き込みのインスタンスへの読み書きが失敗します）。
            </>,
            <>
              <strong>リーダーエンドポイント</strong>：アプリケーションは、クラスターのリーダーエンドポイントにつなぐと、読み取りを複数の Aurora レプリカに分けられます。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="global" title="別のリージョンへの備え（Aurora Global Database）">
        <p>
          Aurora Global Database は、1つのリージョンのプライマリのクラスターに、<strong>別のリージョンのセカンダリのクラスターを最大10</strong>まで付ける形です。
          書き込みのあと、専用のしくみで、ふつう1秒未満の遅れでセカンダリのリージョンへコピーされます。
        </p>
        <ArticleTable
          caption="Aurora Global Database の主な特徴（Amazon Aurora ユーザーガイドから）"
          head={["特徴", "中身"]}
          rows={[
            ["セカンダリのクラスター", "読み取り専用。Aurora のリーダーのインスタンスを足して、そのリージョンの読み取りを受けられる"],
            ["スイッチオーバー", "計画して行う切り替え（リージョンを入れかえる運用など）。データを失わない"],
            ["フェイルオーバー", "プライマリのリージョンで障害が起きたときに、セカンダリへ切り替えて回復する"],
            ["書き込みの転送", "設定すると、セカンダリのクラスターに来た書き込みを、プライマリへ送れる"],
          ]}
        />
        <p>
          AWS のユーザーガイドは、ふつうのレプリケーションより、短い時間で（RTO が小さく）、失うデータも少なく（RPO が小さく）回復できると説明しています。
          RTO は「止まってから戻るまでの時間の目標」、RPO は「どの時点までのデータを戻せればよいかの目標」です。
          同じリージョンの中の Aurora レプリカ（別の AZ）と、別のリージョンへの Aurora Global Database の使い分けは、試験でよく出る組み合わせです。
        </p>
      </ArticleSection>

      <ArticleSection id="signals" title="問題文の合図の言葉">
        <p>このサイトでは、問題文の次の言葉を、答えの方向を決める合図として読むことをおすすめします。</p>
        <Bullets
          items={[
            <>
              「AZ の障害でも止めない」「自動でフェイルオーバー」 → <strong>マルチ AZ</strong>（Aurora なら、別の AZ の Aurora レプリカ）
            </>,
            <>
              「読み取りが多い」「レポートの問い合わせで本番が遅い」 → <strong>リードレプリカ・Aurora レプリカ</strong>（同じデータへの問い合わせが集中するなら、キャッシュの ElastiCache も候補）
            </>,
            <>
              「別のリージョン」「リージョン全体の障害」「世界中の利用者に低い遅延で読ませる」 → <strong>Aurora Global Database</strong>・別のリージョンのリードレプリカ
            </>,
            <>
              「読み取りの量に合わせて自動で増減」 → <strong>Aurora</strong>（Aurora Auto Scaling。RDS のリードレプリカは自動スケーリングしない）
            </>,
          ]}
        />
        <p>
          SAA-C03 の問題では、どの選択肢も「動く」ように見えます。要件と「最優先の制約」を先に決める読み方は「
          <Link href="/articles/saa-study-method" className={LINK}>
            AWS SAA の勉強の進め方
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>データベースの可用性と性能の問題は、分野2と分野3の練習と、模擬試験で出てきます。</p>
        <ArticleCta title="分野2を練習する" href="/sets/saa-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          「レジリエントなアーキテクチャの設計」から{SPEC.practice.total}問を、時間の制限なしで解けます。全問に解説つきです。
        </ArticleCta>
        <ArticleCta title="分野3を練習する" href="/sets/saa-p3-01" label="分野3の練習 第1回を解く（登録なし）">
          「高パフォーマンスなアーキテクチャの設計」から{SPEC.practice.total}問。読み取りの性能やキャッシュの問題が出てきます。
        </ArticleCta>
        <ArticleCta title="本番と同じ条件で力を確かめる" href="/sets/saa-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ {SPEC.mock.total}問・{SPEC.mock.minutes}分。結果の画面に、4つの分野ごとの正答率が出ます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
