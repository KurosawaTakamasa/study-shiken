/*
  ================================================================
  /articles/pyj-python314：Python 3.14 で変わったところ（試験の範囲に関わるもの）
  ================================================================
  出典は、Python の公式ドキュメント（docs.python.org。とくに What's new in Python 3.14）と PEP（peps.python.org）だけ。
  変更の一覧から、試験の範囲の節（docs/research/python-jissen/syllabus.md）に関わるものだけを選んだ。

  ■ コードの例
    どれもこの記事のために書いたもの（主教材・公式の例題のコードは写さない）。
    2026-12-15 に、リポジトリの外のフォルダで `uv run --python 3.14 python -I <ファイル>`（Python 3.14.10）で動かし、
    「実行の結果」は、出た文字をそのまま載せた（メモリの番地のように実行のたびに変わる値が出る例は使わない）。

  ■ 書かないこと
    - どの変更が試験に出るか（協会は公開していない。試験のページには、対象の Python の版も書かれていない）
    - 問題プール（content/questions/）の問題とその正解
*/

import Link from "next/link";

import {
  ArticleCode,
  ArticleCta,
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  Ext,
  type FaqItem,
} from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/sources";

const SLUG = "pyj-python314";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/* ---- コードの例と、Python 3.14 で動かした結果（そのまま） ---- */

const TSTRING_CODE = `from string.templatelib import Interpolation

name = "Python"
version = 3.14
t = t"{name} {version:.1f}"
print(type(t).__name__)
print(t.strings)
print(t.values)
for part in t:
    if isinstance(part, Interpolation):
        print("差し込み:", part.expression, part.value, repr(part.format_spec))
    else:
        print("文字:", repr(part))`;

const TSTRING_OUTPUT = `Template
('', ' ', '')
('Python', 3.14)
差し込み: name Python ''
文字: ' '
差し込み: version 3.14 '.1f'`;

const RENDER_CODE = `def render(template):
    parts = []
    for part in template:
        if isinstance(part, str):
            parts.append(part)
        else:
            parts.append(format(part.value, part.format_spec).upper())
    return "".join(parts)

lang = "python"
print(render(t"I like {lang}!"))
print(f"I like {lang}!")`;

const RENDER_OUTPUT = `I like PYTHON!
I like python!`;

const ANNOTATION_CODE = `def area(r: Radius) -> float:
    return 3.14 * r * r

class Radius(float):
    pass

print(area(2))
print(area.__annotations__)`;

const ANNOTATION_OUTPUT = `12.56
{'r': <class '__main__.Radius'>, 'return': <class 'float'>}`;

const ANNOTATIONLIB_CODE = `import annotationlib

def area(r: Radius) -> float:
    return 3.14 * r * r

print(annotationlib.get_annotations(area, format=annotationlib.Format.STRING))
try:
    print(area.__annotations__)
except NameError as e:
    print("NameError:", e)`;

const ANNOTATIONLIB_OUTPUT = `{'r': 'Radius', 'return': 'float'}
NameError: name 'Radius' is not defined`;

const UNION_CODE = `import typing

print(int | str)
print(typing.Union[int, str])
print(typing.Union[int, str] == (int | str))`;

const UNION_OUTPUT = `int | str
int | str
True`;

const EXCEPT_CODE = `try:
    int("abc")
except ValueError, TypeError:
    print("数にできません")`;

const EXCEPT_OUTPUT = `数にできません`;

const FINALLY_CODE = `def f():
    try:
        return "try"
    finally:
        return "finally"

print(f())`;

const FINALLY_OUTPUT = `finally`;

const LIB_CODE = `import datetime
import operator
import re

d = datetime.date.strptime("2026-12-15", "%Y-%m-%d")
print(d, type(d).__name__)

values = [0, None, "", 5]
print(list(filter(operator.is_not_none, values)))

print(re.search(r"py\\z", "happy") is not None)`;

const LIB_OUTPUT = `2026-12-15 date
[0, '', 5]
True`;

const PATHLIB_CODE = `import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as d:
    src = Path(d) / "a.txt"
    src.write_text("hello", encoding="utf-8")
    dst = src.copy(Path(d) / "b.txt")
    print(dst.name, dst.read_text(encoding="utf-8"))
    moved = dst.move(Path(d) / "c.txt")
    print(moved.name, dst.exists())`;

const PATHLIB_OUTPUT = `b.txt hello
c.txt False`;

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "試験は Python 3.14 に合わせてありますか？",
    answerText:
      "協会の試験のページには、対象の Python の版は書かれていません。このサイトでは、問題のコードを Python 3.14 で動かして確かめています。",
  },
  {
    question: "t-string は f-string の代わりになりますか？",
    answerText:
      "なりません。f-string はすぐに文字列（str）になりますが、t-string は Template というオブジェクトになり、文字列の部分と差し込む値を分けたまま持ちます。どう文字列にするかは、受け取ったコードが決めます。",
  },
  {
    question: "from __future__ import annotations は、もう使えませんか？",
    answerText:
      "Python 3.14 でも使えます。PEP 749 では、少なくとも Python 3.13 のサポートが終わるまでは今の動きのまま残し、そのあとで非推奨の警告を出す予定と書かれています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.whatsNew314,
        SRC.pep750,
        SRC.docsTemplatelib,
        SRC.pep649,
        SRC.pep749,
        SRC.docsAnnotationlib,
        SRC.pep758,
        SRC.pep765,
        SRC.examJissen,
      ]}
      toc={[
        { id: "about", title: "この記事で扱う変更" },
        { id: "tstring", title: "t-string（テンプレート文字列）" },
        { id: "annotations", title: "型ヒントの評価の遅延" },
        { id: "exceptions", title: "例外処理の書き方の変更" },
        { id: "library", title: "標準ライブラリの変更" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        Python 3.14 では、新しい文法や標準ライブラリの機能が入りました。この記事では、その中から、
        Python 3 実践試験の範囲の節に関わる変更を選んで、自作のコードと実行の結果で説明します。
      </p>

      <ArticleSection id="about" title="この記事で扱う変更">
        <p>
          変更の全体は、Python の公式ドキュメントの
          <Ext href={SRC.whatsNew314.url}>What&apos;s new in Python 3.14</Ext>
          にまとまっています。試験のページには対象の Python の版が書かれておらず、どの変更が試験に出るかも公開されていません。
          ここでは「範囲の節に関わるもの」として、次の変更を取り上げます。
        </p>
        <ArticleTable
          caption="この記事で扱う変更と、関わる範囲の章"
          head={["変更", "関わる章"]}
          rows={[
            ["t-string（PEP 750）", "6章 テキストの処理"],
            ["型ヒントの評価の遅延（PEP 649・PEP 749）、Union の表示", "5章 型ヒント"],
            ["except の丸かっこの省略（PEP 758）、finally の中の return の警告（PEP 765）", "3章 Pythonの言語仕様"],
            ["datetime・operator・re・pathlib などの変更", "6章・8章・9章・10章・11章・13章・14章・16章"],
          ]}
        />
        <p>
          コードの例は、どれもこの記事のために書いたもので、Python 3.14 で動かした結果をそのまま載せています。
          3.13 より前の Python では、エラーになったり、結果が違ったりするものがあります。
        </p>
      </ArticleSection>

      <ArticleSection id="tstring" title="t-string（テンプレート文字列）">
        <p>
          f-string の f の代わりに t を付けて書く、新しい文字列の書き方です（PEP 750）。
          f-string はその場で文字列（str）になりますが、t-string は string.templatelib モジュールの Template というオブジェクトになります。
          Template は、文字列の部分と、差し込む値（Interpolation）を分けて持っています。
        </p>
        <ArticleCode caption="t-string の中身を見る" code={TSTRING_CODE} output={TSTRING_OUTPUT} />
        <Bullets
          items={[
            "strings は文字列の部分のタプルで、差し込みが2つなら3つの要素になります（空の文字列も入ります）。",
            "values は、差し込んだ値のタプルです。",
            "for で回すと、空でない文字列の部分と Interpolation が、順に出てきます。",
            "Interpolation の expression は差し込んだ式の文字、value は値、format_spec は「:」の後ろの書式指定です。",
          ]}
        />
        <p>
          Template には、f-string のように文字列に組み立てる働きはありません。書式指定（.1f など）も自動では使われず、
          受け取ったコードが、どう文字列にするかを決めます。次の例は、差し込んだ値だけを大文字にする関数です。
        </p>
        <ArticleCode caption="t-string を受け取って文字列に組み立てる関数" code={RENDER_CODE} output={RENDER_OUTPUT} />
        <Bullets
          items={[
            "差し込む値を別に扱えるので、HTML や SQL のように、値をそのまま入れると危ない場面で、値だけに処理をかけられます。",
            "Template と str を + でつなぐことはできません（PEP 750）。",
          ]}
        />
        <p>
          くわしくは <Ext href={SRC.docsTemplatelib.url}>string.templatelib のドキュメント</Ext> と{" "}
          <Ext href={SRC.pep750.url}>PEP 750</Ext> にあります。
        </p>
      </ArticleSection>

      <ArticleSection id="annotations" title="型ヒントの評価の遅延">
        <p>
          Python 3.14 では、関数やクラスの型ヒント（アノテーション）が、定義したときにはすぐに評価されず、
          必要になったときに評価されるようになりました（PEP 649・PEP 749）。
          そのため、後で定義するクラスの名前を、文字列にしなくても型ヒントに書けます。
        </p>
        <ArticleCode caption="後で定義するクラスを型ヒントに書く" code={ANNOTATION_CODE} output={ANNOTATION_OUTPUT} />
        <p>
          関数を定義した時点では Radius はまだありませんが、エラーになりません。__annotations__ を読んだときに評価され、その時点では Radius があるので、クラスが入っています。
          ただし、評価するときに名前がなければ、NameError になります。新しい annotationlib モジュールを使うと、評価せずに文字列のまま取り出すこともできます。
        </p>
        <ArticleCode caption="annotationlib で型ヒントを文字列のまま取り出す" code={ANNOTATIONLIB_CODE} output={ANNOTATIONLIB_OUTPUT} />
        <Bullets
          items={[
            "annotationlib.Format には、評価する VALUE（ふつうの動き）、名前のないところを ForwardRef にする FORWARDREF、文字列にする STRING があります。",
            "from __future__ import annotations を書いたファイルは、今までどおりの動き（型ヒントを文字列のまま持つ）になります。PEP 749 では、これを後の版で非推奨にする予定が書かれています。",
          ]}
        />
        <p>型ヒントの Union の表示も変わりました。typing.Union[int, str] も、int | str と同じ形で表示されます。</p>
        <ArticleCode caption="Union の表示" code={UNION_CODE} output={UNION_OUTPUT} />
        <p>
          What&apos;s new によると、typing.Union と types.UnionType は同じものになりました。Union[int, str] どうしを比べるときは is ではなく == を使うよう書かれています。
        </p>
      </ArticleSection>

      <ArticleSection id="exceptions" title="例外処理の書き方の変更">
        <p>
          except で2つ以上の例外を受けるとき、as を付けなければ、丸かっこを省けるようになりました（PEP 758）。
          as を付けるときは、今までどおり丸かっこが要ります。
        </p>
        <ArticleCode caption="丸かっこなしで2つの例外を受ける（as なし）" code={EXCEPT_CODE} output={EXCEPT_OUTPUT} />
        <p>
          また、finally の中の return・break・continue で finally から出るコードには、コンパイルのときに SyntaxWarning（警告）が出るようになりました（PEP 765）。
          次のコードを動かすと、標準エラー出力に「SyntaxWarning: &apos;return&apos; in a &apos;finally&apos; block」という警告が出たうえで、結果は finally になります。
          finally の return が、try の return を上書きしてしまうので、気づきにくい誤りのもとになるためです。
        </p>
        <ArticleCode caption="finally の中の return（警告が出る）" code={FINALLY_CODE} output={FINALLY_OUTPUT} />
      </ArticleSection>

      <ArticleSection id="library" title="標準ライブラリの変更">
        <p>範囲の節に関わる標準ライブラリの主な変更です（What&apos;s new in Python 3.14 より）。</p>
        <ArticleTable
          caption="範囲の節に関わる標準ライブラリの主な変更"
          head={["モジュール", "変わったところ"]}
          rows={[
            ["datetime（8章）", "date と time に strptime() が足された（文字列から日付・時刻を作れる）"],
            ["operator（9章）", "is_none() と is_not_none() が足された"],
            ["re（6章）", "\\z が \\Z と同じ意味で使えるようになった。\\B が空の文字列にも一致するようになった"],
            ["unicodedata（6章）", "Unicode のデータベースが 16.0.0 になった"],
            ["pathlib（11章）", "Path に copy()・copy_into()・move()・move_into() が足された"],
            ["argparse（10章）", "選択肢の打ちまちがいに候補を出す suggest_on_error と、ヘルプの色の color が足された"],
            ["json（13章）", "コマンドラインで python -m json が使えるようになった（python -m json.tool より、こちらがすすめられる）"],
            ["urllib.request（14章）", "古い URLopener・FancyURLopener がなくなった（urlopen() などを使う）"],
            ["itertools（9章）", "イテレーターを copy・deepcopy・pickle できなくなった"],
            ["unittest（16章）", "assertStartsWith()・assertHasAttr() などの確かめのメソッドが足された。結果の表示に色が付く"],
          ]}
        />
        <ArticleCode caption="datetime・operator・re の新しい機能" code={LIB_CODE} output={LIB_OUTPUT} />
        <ArticleCode caption="pathlib の copy() と move()" code={PATHLIB_CODE} output={PATHLIB_OUTPUT} />
        <p>
          move() は移動したあとの新しい Path を返し、元の場所のファイルはなくなります。そのため dst.exists() は False です。
        </p>
        <p>
          勉強の進め方は
          <Link href="/articles/pyj-study-method" className={LINK}>
            勉強のしかた
          </Link>
          の記事にまとめています。
        </p>
        <ArticleCta title="Python 3.14 で確かめた問題を解く" href="/practice" label="分野別の練習の一覧へ">
          このサイトの問題のコードは、すべて Python 3.14 で動かして確かめています。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
