/*
  ================================================================
  /articles/pyj-chapters：Python 3 実践試験の出題範囲（章ごとの問題数と、出題されない章・節）
  ================================================================
  章ごとの問題数と「除く」の注は、協会の実践試験のページの表（2026-12-01 からの範囲）で 2026-12-15 に確かめたもの。
  節の名前は、docs/research/python-jissen/syllabus.md（PY-1。主教材の出版社が公開している目次の、節の名前だけ）から使う。

  ■ 主教材（市販の本）の扱い
    書名と章・節の名前だけを使い、本の文・例・コード・説明は写さない（docs/spec/22-python-jissen.md 3-2）。
    節ごとの勉強のしかたは、Python の公式ドキュメント（docs.python.org）の該当するページを案内する形で書く。
  ■ このサイトの数
    模擬試験の章ごとの数は公式の数どおり。回の数（今は模擬試験2回）と練習の問題の数は、このサイトが決めた目安なので、そう書く。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/sources";

const SLUG = "pyj-chapters";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 公式ドキュメント（日本語・3.14）の標準ライブラリのページの URL を作る（例："re" → …/library/re.html） */
const lib = (name: string) => `https://docs.python.org/ja/3.14/library/${name}.html`;

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "主教材を読まないと合格できませんか？",
    answerText:
      "範囲は主教材の章と節で決まっていますが、問われるのは Python の言語と標準ライブラリの使い方です。このサイトでは、問題の中身を Python の公式ドキュメントで確かめて作っています。主教材を使うかどうかは、自分に合う勉強のしかたで決めてください。",
  },
  {
    question: "問題の出ない章は、勉強しなくてよいですか？",
    answerText:
      "試験のページの表では、数値の処理・データ圧縮とアーカイブと永続化・HTML/XMLを扱う・並行処理、並列処理の4章は0問です。試験の点数だけを考えるなら、ほかの章を先に勉強するのがよいでしょう。",
  },
  {
    question: "サードパーティ製のパッケージは出題されますか？",
    answerText:
      "試験のページには「出題は、主教材からほとんどのサードパーティ製パッケージを除いています」と書かれています。表の注で除かれていないのは、環境の章の pip・uv と、コーディング規約の章の Ruff です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.examJissen, SRC.docsLibrary, SRC.docsTutorial, SRC.pep8]}
      toc={[
        { id: "rule", title: "範囲の決まり方" },
        { id: "table", title: "章ごとの問題数" },
        { id: "excluded", title: "出題されない章と節" },
        { id: "groups", title: "章ごとの勉強のしかた" },
        { id: "site", title: "このサイトの分野の番号と回" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Python 3 実践試験は、出題の範囲と章ごとの問題数が、協会の試験のページで公開されています。
        この記事では、2026年12月1日からの範囲の表を、出題されない章・節とあわせて整理します。
      </p>

      <ArticleSection id="rule" title="範囲の決まり方">
        <Bullets
          items={[
            "範囲は、主教材『改訂新版 Python実践レシピ』（技術評論社）の章と節で決まっています。",
            "40問が、問題の出る15の章に、決まった数ずつ割り振られています。",
            "章の中の一部の節は「除く」とされ、出題されません。",
            "試験のページには「出題は、主教材からほとんどのサードパーティ製パッケージを除いています」と書かれています。",
          ]}
        />
        <p>
          この記事で使うのは、章と節の名前だけです（節の名前は、出版社が公開している主教材の目次によります）。
          中身は、Python の公式ドキュメントで確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="table" title="章ごとの問題数">
        <ArticleTable
          caption="章ごとの問題数（2026年12月1日から。協会の試験のページより）"
          head={["章", "章の名前", "問題数", "割合"]}
          rows={[
            ["1章", "Pythonの環境", "1問", "2.5%"],
            ["2章", "コーディング規約", "2問", "5.0%"],
            ["3章", "Pythonの言語仕様", "7問", "17.5%"],
            ["4章", "Pythonのクラス", "3問", "7.5%"],
            ["5章", "型ヒント", "2問", "5.0%"],
            ["6章", "テキストの処理", "4問", "10.0%"],
            ["7章", "数値の処理", "0問", "0%"],
            ["8章", "日付と時刻の処理", "2問", "5.0%"],
            ["9章", "データ型とアルゴリズム", "5問", "12.5%"],
            ["10章", "汎用OS・ランタイムサービス", "2問", "5.0%"],
            ["11章", "ファイルとディレクトリへのアクセス", "2問", "5.0%"],
            ["12章", "データ圧縮とアーカイブと永続化", "0問", "0%"],
            ["13章", "特定のデータフォーマットを扱う", "2問", "5.0%"],
            ["14章", "インターネット上のデータを扱う", "2問", "5.0%"],
            ["15章", "HTML/XMLを扱う", "0問", "0%"],
            ["16章", "テスト", "3問", "7.5%"],
            ["17章", "デバッグ", "2問", "5.0%"],
            ["18章", "暗号関連", "1問", "2.5%"],
            ["19章", "並行処理、並列処理", "0問", "0%"],
          ]}
        />
        <p>
          3章・9章・6章の3つで16問、全体の4割になります。一方で、1問や2問の章が10あり、合わせると18問です。
          問題の多い章を固めつつ、少ない章も落とさないことが大切です。
        </p>
      </ArticleSection>

      <ArticleSection id="excluded" title="出題されない章と節">
        <p>
          7章・12章・15章・19章は0問で、章ごと出題されません。そのほかの章でも、次の節は「除く」とされています。
        </p>
        <ArticleTable
          caption="出題されない節（協会の試験のページの注より。節の名前は主教材の目次）"
          head={["章", "出題されない節"]}
          rows={[
            ["5章 型ヒント", "5.2 mypy・5.3 一歩進んだ型ヒントの活用"],
            ["8章 日付と時刻の処理", "8.4 dateutil"],
            ["9章 データ型とアルゴリズム", "9.3 bisect・9.5 pprint"],
            ["10章 汎用OS・ランタイムサービス", "10.5 click"],
            ["13章 特定のデータフォーマットを扱う", "13.4 PyYAML・13.5 openpyxl・13.6 Pillow"],
            ["14章 インターネット上のデータを扱う", "14.3 Requests・14.4 HTTPX"],
            ["16章 テスト", "16.4 pytest"],
            ["17章 デバッグ", "17.3 traceback"],
            ["18章 暗号関連", "18.3 cryptography"],
          ]}
        />
        <p>
          5章は 5.1 の「型ヒント」の節だけが残るので、型ヒントの書き方と意味が中心になります。
          除かれた節のほとんどはサードパーティ製のパッケージで、残る範囲は Python の標準ライブラリが中心です。
        </p>
      </ArticleSection>

      <ArticleSection id="groups" title="章ごとの勉強のしかた">
        <p>出題される節と、学ぶときのポイントをまとめます（ポイントは、このサイトの考え方です）。</p>
        <ArticleTable
          caption="出題される節と、学ぶときのポイント"
          head={["章", "出題される節", "学ぶときのポイント"]}
          rows={[
            ["1章 環境", "pip・venv・uv", "仮想環境を作る・パッケージを入れるコマンドの意味"],
            ["2章 コーディング規約", "PEP 8・Ruff", "名前の付け方・字下げ・import の書き方などの決まり"],
            [
              "3章 言語仕様",
              "例外処理・with 文・構造的パターンマッチ・関数の引数・アンパック・内包表記とジェネレーター式・ジェネレーター・デコレーター",
              "コードの出力を自分で追えるか。問題がいちばん多い章",
            ],
            ["4章 クラス", "class 構文・属性とメソッド・継承・dataclass・オブジェクト関連関数", "property・classmethod・super の動き"],
            ["5章 型ヒント", "型ヒント", "list[int]・X | None などの書き方と意味"],
            ["6章 テキスト", "str と string・f-string・t-string・re・unicodedata", "文字列のメソッドと書式指定、正規表現の結果"],
            ["8章 日付と時刻", "datetime・time・zoneinfo", "日付の計算と、タイムゾーンの扱い"],
            ["9章 データ型", "sorted・sort と operator・collections・enum・itertools・copy", "並べかえの key と、浅いコピー・深いコピーの違い"],
            ["10章 OS・ランタイム", "os・io・sys・argparse", "コマンドラインの引数と、環境の情報の取り出し方"],
            ["11章 ファイル", "pathlib・tempfile・shutil", "パスの組み立てと、ファイルのコピー・移動"],
            ["13章 データ形式", "csv・json・tomllib", "読み書きの関数と、返ってくる値の型"],
            ["14章 インターネット", "urllib.parse・urllib.request・base64", "URL の分解と組み立て、エンコードとデコード"],
            ["16章 テスト", "doctest・unittest・unittest.mock", "テストの書き方と、モックで置きかえるしくみ"],
            ["17章 デバッグ", "pdb と breakpoint・timeit・logging", "ログのレベルと、デバッガーの使い方"],
            ["18章 暗号", "secrets・hashlib", "安全な乱数と、ハッシュ値の作り方"],
          ]}
        />
        <p>
          標準ライブラリのモジュールは、
          <Ext href={SRC.docsLibrary.url}>Python 標準ライブラリ（公式ドキュメント）</Ext>
          で1つずつ調べられます。たとえば正規表現は
          <Ext href={lib("re")}>re モジュールのページ</Ext>
          、日付は
          <Ext href={lib("datetime")}>datetime モジュールのページ</Ext>
          です。言語の基本は
          <Ext href={SRC.docsTutorial.url}>Python チュートリアル（公式ドキュメント）</Ext>
          、コーディング規約は
          <Ext href={SRC.pep8.url}>PEP 8</Ext>
          で確かめられます。
        </p>
      </ArticleSection>

      <ArticleSection id="site" title="このサイトの分野の番号と回">
        <p>
          このサイトでは、問題の出る15の章を、分野1〜15と呼んでいます。問題の出ない章を飛ばして数えるので、
          7章から後は、分野の番号と章の番号がずれます（たとえば分野7が8章「日付と時刻の処理」、分野15が18章「暗号関連」）。
        </p>
        <Bullets
          items={[
            "模擬試験は、本番と同じ40問・75分で、章ごとの問題数も上の表のとおりです。",
            "今ある模擬試験は2回です。回の数は、このサイトが決めた目安です。",
            "分野別の練習は、1回10問です（10問という数も、このサイトの目安です）。",
          ]}
        />
        <p>
          勉強の順番と時間の配り方は、
          <Link href="/articles/pyj-study-method" className={LINK}>
            勉強のしかた
          </Link>
          の記事にまとめました。
        </p>
        <ArticleCta title="分野ごとに解いてみる" href="/practice" label="分野別の練習の一覧へ">
          15の分野の第1回は、登録しなくても解けます。正答率の低い分野から勉強すると、時間を有効に使えます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
