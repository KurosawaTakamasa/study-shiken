/*
  ================================================================
  /articles/saa-s3-storage-classes：SAA の S3 ストレージクラスの選び方（取り出しの速さ・最小保存期間・ライフサイクル）（2026-12-07）
  ================================================================
  分野4（コストを最適化したアーキテクチャの設計）のテーマ別の記事です。SAA-C03 でよく出る
  「アクセスの頻度」と「取り出しまでに待てる時間」から S3 のストレージクラスを選ぶ考え方を、表でまとめます。

  ■ 出典の扱い
    耐久性・可用性・AZ の数・最小保存期間・最小課金サイズ・取り出しの時間・Intelligent-Tiering の日数・ライフサイクルの決まりは、
    2026-12-07 に Amazon S3 ユーザーガイド（英語版）を開いて確かめたことだけを書いています（src/lib/aws-sources.ts の s3〜）。
    料金の金額は地域や時期で変わるので書きません（「取り出しの料金がかかる」「かからない」だけを書く）。
    S3 Express One Zone は、最小保存期間について資料どうしで書き方が食い違っていたので、表に入れず、ひとことだけ触れます。
    「選ぶときの順番」は、このサイトからの提案だと分かるように書いています。

  ■ 問題プールとの関係
    問題プール（content/questions/）の問題・正解・解説は使いません（記事はだれでも読めるので、解く前に正解が見えてしまうため）。
    例の状況は、この記事のために考えたものです。
*/

import { specOf } from "@study-shiken/cert-ui/site";
import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED_1207, SRC } from "@/lib/aws-sources";
import { SITE } from "@/lib/site";

const SLUG = "saa-s3-storage-classes";
export const metadata = articleMetadata(SLUG);

/** 模擬試験・練習の問題数と時間（サイトの設定から読む。数字を書き写すと、設定を変えたときに食い違うため） */
const SPEC = specOf(SITE);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "S3 Standard-IA と S3 One Zone-IA は、何が違いますか？",
    answerText:
      "データを置く アベイラビリティーゾーン（AZ）の数が違います。Standard-IA は3つ以上の AZ に置くので、1つの AZ が失われてもデータは残ります。One Zone-IA は1つの AZ にだけ置くので、その AZ が失われるとデータも失われます。そのぶん安く、作り直せるデータ（ほかに元があるコピーなど）に向いています。",
  },
  {
    question: "S3 Glacier Instant Retrieval と S3 Glacier Flexible Retrieval は、どう使い分けますか？",
    answerText:
      "取り出しまでに待てるかどうかで分けます。Glacier Instant Retrieval は、ミリ秒で取り出せ、四半期に1回くらい読むデータ向けです。Glacier Flexible Retrieval は、読む前に復元（リストア）が要り、数分から数時間かかります。年に1回くらいしか読まず、待ってもよいデータ向けです。",
  },
  {
    question: "アクセスの頻度が分からないデータは、どのストレージクラスにしますか？",
    answerText:
      "S3 Intelligent-Tiering が向いています。30日続けてアクセスがないと低頻度の層へ、90日続けてアクセスがないとアーカイブインスタントの層へ、自動で移します。取り出しの料金はかかりませんが、オブジェクトごとに少額の監視と自動化の料金がかかります。128 KB 未満のオブジェクトは監視されず、いつも高頻度の層に置かれます。",
  },
  {
    question: "最小保存期間より前にオブジェクトを消すと、どうなりますか？",
    answerText:
      "残りの日数分の料金がかかります。たとえば Standard-IA（最小30日）のオブジェクトを10日で削除・上書き・別のクラスへ移すと、ふつうの保存料金に加えて、30日に足りない日数分の料金がかかります。Glacier の各クラス（90日・180日）でも同じです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED_1207}
      sources={[SRC.s3StorageClasses, SRC.s3IntelligentTiering, SRC.s3RetrievalOptions, SRC.s3LifecycleTransitions, SRC.domain4]}
      toc={[
        { id: "axis", title: "選ぶときの2つの軸" },
        { id: "table", title: "ストレージクラスの比べ方" },
        { id: "glacier", title: "Glacier の取り出しの種類と時間" },
        { id: "it", title: "S3 Intelligent-Tiering のしくみ" },
        { id: "lifecycle", title: "ライフサイクルで移すときの決まり" },
        { id: "order", title: "問題を読むときの順番" },
        { id: "practice", title: "このサイトで練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Amazon S3 には、料金と取り出しの速さが違う「ストレージクラス」がいくつもあります。AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）では、
        「このデータには、どのストレージクラスがいちばん安く、要件も満たすか」という問題がよく出ます。
        この記事では、Amazon S3 ユーザーガイドをもとに、ストレージクラスの違いと、ライフサイクルで移すときの決まりをまとめます。
      </p>

      <ArticleSection id="axis" title="選ぶときの2つの軸">
        <p>ストレージクラスの違いは、おおまかに次の2つの軸で整理できます。</p>
        <Bullets
          items={[
            <>
              <strong>どのくらいの頻度で読むか</strong>：よく読むデータは保存の料金が高く取り出しの料金がないクラス、あまり読まないデータは保存の料金が安く、
              取り出すたびに料金がかかるクラスが向きます。
            </>,
            <>
              <strong>読みたいときに、どのくらい待てるか</strong>：ミリ秒で読めるクラスと、先に復元（リストア）が要り、数分から数時間かかるクラスがあります。
            </>,
          ]}
        />
        <p>
          このほかに、<strong>データを置く アベイラビリティーゾーン（AZ）の数</strong>（1つか、3つ以上か）と、<strong>最小保存期間</strong>
          （それより早く消しても、その期間分の料金がかかる日数）も、選ぶときの条件になります。分野4の全体は「
          <Link href="/articles/saa-domains" className={LINK}>
            SAA-C03 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="table" title="ストレージクラスの比べ方">
        <p>
          耐久性（データを失わない度合い）は、どのクラスも 99.999999999%（イレブンナイン）に設計されています。違うのは、可用性・AZ の数・最小保存期間・取り出しの速さです。
        </p>
        <ArticleTable
          caption="S3 のストレージクラスの比べ方（Amazon S3 ユーザーガイドの比較表をもとに作成。可用性は設計上の値）"
          head={["ストレージクラス", "向いているデータ", "AZ の数", "最小保存期間", "取り出しの速さ", "取り出しの料金"]}
          rows={[
            ["S3 Standard", "よく読むデータ（月に1回より多い）", "3つ以上", "なし", "ミリ秒", "なし"],
            ["S3 Intelligent-Tiering", "アクセスの頻度が分からない・変わるデータ", "3つ以上", "なし", "ミリ秒（自分で有効にするアーカイブの層を除く）", "なし（監視と自動化の料金がかかる）"],
            ["S3 Standard-IA", "長く置き、あまり読まない（月に1回くらい）データ", "3つ以上", "30日", "ミリ秒", "あり"],
            ["S3 One Zone-IA", "作り直せる、あまり読まない（月に1回くらい）データ", "1つ", "30日", "ミリ秒", "あり"],
            ["S3 Glacier Instant Retrieval", "長く保管し、四半期に1回くらい読むデータ", "3つ以上", "90日", "ミリ秒", "あり"],
            ["S3 Glacier Flexible Retrieval", "長く保管し、年に1回くらい読むデータ", "3つ以上", "90日", "数分〜数時間（復元が要る）", "あり（一括取り出しは無料）"],
            ["S3 Glacier Deep Archive", "長く保管し、年に1回より少なく読むデータ", "3つ以上", "180日", "数時間（復元が要る）", "あり"],
          ]}
        />
        <p>表を読むときのポイントは、次のとおりです。</p>
        <Bullets
          items={[
            <>
              <strong>1つの AZ だけのクラス</strong>：One Zone-IA は、1つの AZ にだけデータを置きます。その AZ が失われるとデータも失われるので、
              「作り直せる」「ほかに元がある」データにだけ使います。ほかのクラス（Express One Zone を除く）は、1つの AZ が失われてもデータが残るように設計されています。
            </>,
            <>
              <strong>128 KB の最小課金サイズ</strong>：Standard-IA・One Zone-IA・Glacier Instant Retrieval では、128 KB より小さいオブジェクトも 128 KB として料金がかかります。
              小さいファイルがとても多いときは、かえって高くなることがあります。
            </>,
            <>
              <strong>アーカイブのメタデータ</strong>：Glacier Flexible Retrieval と Glacier Deep Archive では、オブジェクトごとに 40 KB のメタデータの分の料金が加わります
              （8 KB は S3 Standard の料金、32 KB はそのクラスの料金）。
            </>,
          ]}
        />
        <p>
          このほかに、1つの AZ の中でとても速く読み書きするための S3 Express One Zone もあります（ディレクトリバケットという別の種類のバケットで使い、
          ライフサイクルでの移動には対応していません）。コストを下げる問題で選ぶ対象になることは少ないので、上の表には入れていません。
        </p>
      </ArticleSection>

      <ArticleSection id="glacier" title="Glacier の取り出しの種類と時間">
        <p>
          Glacier Flexible Retrieval と Glacier Deep Archive のオブジェクトは、そのままでは読めません。先に復元（RestoreObject）を頼み、
          一時的なコピーができてから読みます。復元には、速さの違う3つの種類があります。
        </p>
        <ArticleTable
          caption="復元の種類ごとの、取り出しにかかる時間（Amazon S3 ユーザーガイドから）"
          head={["取り出しの種類", "Glacier Flexible Retrieval", "Glacier Deep Archive"]}
          rows={[
            ["迅速（Expedited）", "1〜5分", "使えない"],
            ["標準（Standard）", "3〜5時間", "12時間以内"],
            ["一括（Bulk）", "5〜12時間（取り出しの料金は無料）", "48時間以内"],
          ]}
        />
        <p>
          SAA-C03 の問題では、「監査のときに数時間以内に取り出せればよい」「急ぎで数分以内に必要になることがある」のように、
          <strong>取り出しまでの時間の数字</strong>が条件として書かれます。その数字と上の表を照らし合わせて、条件を満たす中でいちばん安いクラスを選びます。
          たとえば「12時間以内」なら Deep Archive の標準でも間に合いますが、「数分以内」なら Deep Archive は選べません。
          なお、Glacier Instant Retrieval は名前に Glacier と付いていますが、復元は要らず、ミリ秒で読めます。
        </p>
      </ArticleSection>

      <ArticleSection id="it" title="S3 Intelligent-Tiering のしくみ">
        <p>
          Intelligent-Tiering は、オブジェクトごとのアクセスを見て、自動で安い層へ移すストレージクラスです。アクセスがあると、高頻度の層に戻ります。
        </p>
        <ArticleTable
          caption="Intelligent-Tiering の層（Amazon S3 ユーザーガイドから）"
          head={["層", "移るとき", "読むとき"]}
          rows={[
            ["高頻度アクセス（Frequent Access）", "新しいオブジェクトは、まずここ", "ミリ秒"],
            ["低頻度アクセス（Infrequent Access）", "30日続けてアクセスがない（自動）", "ミリ秒"],
            ["アーカイブインスタントアクセス（Archive Instant Access）", "90日続けてアクセスがない（自動）", "ミリ秒"],
            ["アーカイブアクセス（Archive Access）", "自分で有効にしたときだけ。90日以上アクセスがない", "復元が要る"],
            ["ディープアーカイブアクセス（Deep Archive Access）", "自分で有効にしたときだけ。180日以上アクセスがない", "復元が要る"],
          ]}
        />
        <p>
          取り出しの料金と最小保存期間はありませんが、オブジェクトごとに少額の監視と自動化の料金がかかります。
          また、<strong>128 KB 未満のオブジェクトは監視されず、いつも高頻度の層</strong>に置かれます（監視の料金もかかりません）。
          「アクセスの頻度が分からない」「予測できない」と書かれていたら、まず Intelligent-Tiering を考えます。
        </p>
      </ArticleSection>

      <ArticleSection id="lifecycle" title="ライフサイクルで移すときの決まり">
        <p>
          S3 ライフサイクルは、「作ってから◯日たったら、別のクラスへ移す（または削除する）」というルールを決めておく機能です。
          移せる向きには決まりがあり、AWS は「滝（ウォーターフォール）」のように、上から下へだけ移せると説明しています。
        </p>
        <ArticleTable
          caption="ライフサイクルで移せる先（Amazon S3 ユーザーガイドから。主なもの）"
          head={["移す元", "移せる先"]}
          rows={[
            ["S3 Standard", "Standard-IA・Intelligent-Tiering・One Zone-IA・Glacier の3つのクラス"],
            ["S3 Standard-IA", "Intelligent-Tiering・One Zone-IA・Glacier の3つのクラス"],
            ["S3 One Zone-IA", "Glacier Flexible Retrieval・Glacier Deep Archive"],
            ["S3 Glacier Instant Retrieval", "Glacier Flexible Retrieval・Glacier Deep Archive"],
            ["S3 Glacier Flexible Retrieval", "Glacier Deep Archive だけ"],
            ["S3 Glacier Deep Archive", "（ライフサイクルで移せる先はない）"],
          ]}
        />
        <p>あわせて、次の決まりも覚えておきます。</p>
        <Bullets
          items={[
            <>
              <strong>最小保存期間より前に移す・消すと、残りの日数分の料金</strong>がかかります。1つのルールの中で、最小保存期間がたつ前に次のクラスへ移すことはできません。
            </>,
            <>
              <strong>128 KB より小さいオブジェクトは、既定ではどのクラスへも移しません</strong>（2024年9月からの決まり。オブジェクトのサイズの条件を付ければ移せます）。
              小さいオブジェクトでは、移すための要求の料金のほうが、保存の料金の節約より大きくなることがあるためです。
            </>,
            <>
              <strong>Glacier に入れたものを上のクラスへ戻すとき</strong>は、ライフサイクルではなく、復元してからコピーします。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="order" title="問題を読むときの順番">
        <p>
          SAA-C03 のコストの問題では、どの選択肢も「データは保存できる」ので、条件に合わないものを消していくのが近道です。このサイトでは、次の順番で読むことをおすすめします。
        </p>
        <Bullets
          items={[
            <>
              <strong>1. 取り出しまでに待てる時間</strong>：「すぐに」「ミリ秒で」なら、復元の要るクラス（Flexible・Deep Archive）を消す。時間の数字があれば、取り出しの表と照らし合わせる。
            </>,
            <>
              <strong>2. AZ が失われても残す必要があるか</strong>：作り直せないデータなら、One Zone-IA を消す。
            </>,
            <>
              <strong>3. どのくらいの頻度で読むか</strong>：月に1回・四半期に1回・年に1回などの頻度から、残ったクラスのうちいちばん安いものを選ぶ。頻度が分からなければ Intelligent-Tiering。
            </>,
            <>
              <strong>4. どのくらいの期間置くか</strong>：最小保存期間より短く消すデータなら、期間の長いクラスは逆に高くなることがある。
            </>,
          ]}
        />
        <p>
          SAA-C03 の問題の読み方の全体は「
          <Link href="/articles/saa-study-method" className={LINK}>
            AWS SAA の勉強の進め方
          </Link>
          」にもまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトで練習する">
        <p>ストレージクラスの選び方は、分野4の練習と模擬試験で、ほかのコストの問題（EC2 の買い方・データ転送など）とあわせて出てきます。</p>
        <ArticleCta title="分野4を練習する" href="/sets/saa-p4-01" label="分野4の練習 第1回を解く（登録なし）">
          「コストを最適化したアーキテクチャの設計」から{SPEC.practice.total}問を、時間の制限なしで解けます。全問に解説つきです。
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
