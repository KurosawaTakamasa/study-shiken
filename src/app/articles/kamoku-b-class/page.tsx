/*
  ================================================================
  /articles/kamoku-b-class：記事「科目Bのクラス（オブジェクト指向）の読み方」
  ================================================================
  クラス・インスタンス・メンバ変数・メソッド・コンストラクタを使うプログラムの読み方を説明する記事です。
  「プログラムの追い方」より前に、「この書き方が何を表しているか」が分からずに止まる人が多いので、
  言葉の意味を整理し、インスタンスを1つの箱として表に書く方法を、記事専用の例題1問で説明します。
  「科目B オブジェクト指向」「科目B クラス 擬似言語」のように探す人に向けた記事です。

  ■ 書いてあることの根拠と、書いていないこと
    - 擬似言語の書き方（メンバ変数・メソッドへのアクセスの「.」、未定義）は、
      docs/research/fe-kamoku-b-facts-2026-11-14.md の6章（擬似言語の記述形式）から。
    - 「IPA の記述形式には、クラスを宣言する書き方の決まりがない」ことは、同じ6章の一覧（宣言は手続・関数と変数だけ）と、
      docs/spec/03-features.md 10章（/playground のクラスの書き方を決めたときの記録）に合わせて書いています。
    - 試験要綱の出題範囲（事実集の5章）には「クラス」という言葉はありません。そのため「クラスが出題範囲に挙がっている」とは書かず、
      「記述形式の演算子に『.』がある」「このサイトの問題でも、連結リストや木の問題で使う」とだけ書いています。
    - 公開問題・サンプル問題の「どの問にクラスが出たか」は、事実集に記録がないので書いていません。
    - 「クラス: Plant」の宣言は、このサイトの擬似言語を動かすページで使える書き方で、IPA の書き方ではありません（本文にも書いています）。
      継承は実行エンジンが扱わない（shared/pseudo/interpreter.ts の先頭）ので、そのことも本文に書いています。
    - 「表の書き方」「よくある間違い」は、公式の決まりではなく、読み方の一例です。
    - 「未定義かどうかを if や while で確かめている」は、数えた記録がないので「ほとんど」ではなく「多い」と書いています（2026-11-21 レビュー）。

  ■ 例題について（大事な決まり）
    例題（鉢植えのクラス Plant。インスタンス p・q と、メソッド grow）は、この記事のために新しく作ったものです。
    プログラムは src/lib/article-programs.ts の PLANT_CLASS_PROGRAM にあります（単体テストから実行して確かめるため）。
    ■ 問題プールと重ならないことの確かめ方（2026-11-21）
      theme だけでなく、プログラムの形でも調べました。content/questions/body と content/sns/body の全問のうち、
      細かい分野がオブジェクト指向（oop）の問題すべて（alg-0044・0139〜0145・0161・0162・0169・0177・0178・0185・0193・0194・
      0201・0209・0210・0217・0225・0226・0233・0241・0242・0249。sns には oop の問題はない）のクラスの説明とプログラムを読み、
      さらに全問の本文・解答（key）から「Plant」「grow」「height」「times」「植物」「鉢」などの言葉を探しました。
      見つかったのは、図（SVG）の height という属性と、別の分野の問題（alg-0251。stack-queue）の配列の名前 times だけで、同じ題材・同じ名前のクラスはありませんでした。そのうえで、次のことを確かめています。
        - alg-0044（Counter の add と、b ← a・b ← c の付け替え）は「1つのメソッドで値を足す」点が近いですが、
          alg-0044 の答えは参照の付け替えのあとの値です。例題は参照の付け替えをせず、別のインスタンスのメンバ変数を引数に渡すこともしません
          （alg-0044 の c.add(a.value) の形を避けた）。よくある間違いの「同じインスタンスを指す2つの変数」は、
          r ← p のあとに1回メソッドを呼ぶだけの短い例で、alg-0044 の main の流れ（代入し直したあとの値）は書いていません。
        - alg-0241（件数・合計・最大を覚えるクラス）・alg-0177（大域の連番）・alg-0209（拒否した回数）は、
          回数を数えるメンバ変数がある点が近いですが、どれも答えは途中の初期化・大域変数・範囲の判定に関わる値で、例題からは分かりません。
        - alg-0193（引数で受け取ったインスタンスの変更）・alg-0145（浅いコピーと深いコピー）・alg-0226（同じインスタンスかの比較）は、
          記事では扱っていません。
      content/questions/ では別の作業が新しい問題を作っているので、実装の最後（2026-11-21）にもう一度同じ方法で調べ直しました
      （body は 320 件・sns は 198 件。oop の問題は上の26問から増えておらず、上の言葉もクラスの名前としては見つかりませんでした）。
    ■ 実行して確かめたこと（shared/pseudo の runPseudo。src/lib/article-programs.test.ts で毎回確かめる）
      - main の出力は 8, 2, 9, 1（答えのア）。本文の表のとおり、15〜19行目のあとの p・q の中身は
        トマト 5・0 → バジル 3・0 → トマト 7・1 → バジル 9・1 → トマト 8・2。
      - コンストラクタの7行目を実行した時点では、times は 0、height は未定義。
      - メンバ変数を大域変数のように共有すると読むと 12, 3, 12, 3（イ）。times だけを共有だと読むと 8, 3, 9, 3（ウ）。
        コンストラクタの height ← h を見落として 0 から始めると 3, 2, 6, 1（エ）。
      - r ← p のあとの r.grow(5) で、p.height も 13・p.times も 3 になる（q は 9 のまま）。
      - 「Plant: s」のあとの s.grow(1) は、その行でエラー（s は未定義）。times の「← 0」を消すと、12行目でエラー。
    プログラムを直したら、テストと本文の表・答えを一緒に直します。

  ■ 句読点
    記事の本文は「、」「。」です。例題の問題文とクラスの説明の表だけは、試験の問題文に合わせて「，」「。」にしています（CLAUDE.md「文章の書き方」）。
*/

import Link from "next/link";

import {
  ArticleCta,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type Source,
  type TocItem,
} from "@/components/article/ArticlePage";
import { PLANT_CLASS_PROGRAM } from "@/lib/article-programs";
import { articleMetadata } from "@/lib/articles";

/** この記事の名前（URL と、src/lib/articles.ts の一覧で使う） */
const SLUG = "kamoku-b-class";

// 題名・説明・正規の URL・SNS のカード（src/lib/articles.ts）
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 字下げした文字の図（インスタンスの箱と矢印）を表示する枠のクラス。プログラムの枠と同じ見た目にそろえる */
const FIGURE = "overflow-x-auto rounded-md border border-line bg-bg p-3 font-mono text-sm leading-relaxed";

/** 目次（下の ArticleSection の id・見出しと同じものを書く） */
const TOC: TocItem[] = [
  { id: "appear", title: "科目Bでのクラスの出方" },
  { id: "words", title: "言葉の整理" },
  { id: "table", title: "インスタンスごとの表の書き方" },
  { id: "example", title: "例題：2つのインスタンスを追う" },
  { id: "mistakes", title: "よくある間違い" },
  { id: "practice", title: "擬似言語を動かすページで確かめる" },
];

/** 出典（IPA の公式資料） */
const SOURCES: Source[] = [
  {
    label: "IPA 試験で使用する情報技術に関する用語・プログラム言語など Ver.5.1（擬似言語の記述形式）",
    url: "https://www.ipa.go.jp/shiken/syllabus/doe3um0000002djj-att/shiken_yougo_ver5_1.pdf",
  },
  {
    label: "IPA 試験要綱 Ver.5.6（科目Bの出題範囲）",
    url: "https://www.ipa.go.jp/shiken/syllabus/rcu1hd00000141gq-att/youkou_ver5_6.pdf",
  },
];

/**
 * プログラムを、行番号つきで表示する（この記事の中だけで使う部品。トレースの記事の Program と同じ作り）。
 *
 * 行番号には select-none（文字を選べなくする指定）と aria-hidden（読み上げソフトに読ませない指定）を付けています。
 * こうすると、プログラムをなぞってコピーしたときに行番号が入らず、/playground にそのまま貼り付けられます。
 *
 * @param props.lines プログラムの各行
 * @param props.label 読み上げソフトに伝える、このプログラムの名前
 */
function Program({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    /*
      スマホの幅で長い行が入りきらないときは、この枠の中だけ横にスクロールします。
      tabIndex={0}・role="group"・aria-label は、キーボードでも選んでスクロールでき、
      読み上げソフトに何のまとまりかを伝えるためのものです。
    */
    <pre
      className="overflow-x-auto rounded-md border border-line bg-bg p-3 font-mono text-sm leading-relaxed focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      tabIndex={0}
      role="group"
      aria-label={label}
    >
      {lines.map((line, i) => (
        // key ＝ React が行を見分けるための印。行は並べ替えないので、番号を使ってよい
        <span key={i} className="block">
          <span aria-hidden="true" className="mr-3 inline-block w-6 select-none text-right text-sub">
            {i + 1}
          </span>
          {line}
        </span>
      ))}
    </pre>
  );
}

/**
 * 字下げした文字で書いた図（インスタンスの箱と、変数からの矢印）を表示する。
 * 画像を使わずに文字で書くのは、読み上げソフトでも読め、紙に書くときの形にそのまま近いからです。
 * 図の意味は、すぐ前後の本文でも文章で説明しています（図だけに頼らないため）。
 *
 * @param props.text 図の文字（改行を含む）
 * @param props.label 読み上げソフトに伝える、この図の名前
 */
function Figure({ text, label }: { text: string; label: string }) {
  return (
    <pre className={FIGURE} role="img" aria-label={label}>
      {text}
    </pre>
  );
}

/** 記事「科目Bのクラス（オブジェクト指向）の読み方」のページ */
export default function KamokuBClassArticle() {
  return (
    <ArticlePage slug={SLUG} toc={TOC} sources={SOURCES} checked="2026年11月14日">
      <p>
        科目Bのプログラムには、<code className="font-mono">p.height</code> や <code className="font-mono">q.grow(6)</code> のように「.」でつないだ書き方が出てくることがあります。
        クラス（オブジェクト指向）の書き方です。プログラムの流れは追えるのに、この書き方が出てくると止まってしまう、という人は少なくありません。
      </p>
      <p>
        この記事では、追い方の前に<strong>「この書き方が何を表しているか」</strong>を整理し、インスタンスを1つの箱として表に書く方法を、
        この記事のために作った例題で説明します。書いた表が合っているかは、このサイトの
        <Link href="/playground" className={LINK}>
          擬似言語を動かすページ
        </Link>
        で確かめられます。
      </p>

      <ArticleSection id="appear" title="科目Bでのクラスの出方">
        <p>
          IPA の擬似言語の記述形式には、演算子の一覧に「.」（メンバ変数・メソッドへのアクセス）があります。
          一方で、記述形式で宣言の書き方が決まっているのは手続・関数と変数だけで、<strong>クラスを宣言する書き方の決まりはありません</strong>。
        </p>
        <p>
          そのため、クラスはプログラムの中には書かれず、<strong>問題文の表や文章で説明されることが多い</strong>です。たとえば、次のような表です（この記事の例題のクラスです）。
        </p>
        <ArticleTable
          caption="クラス Plant の説明（問題文の表の形）"
          head={["名前", "種類", "説明"]}
          rows={[
            ["name", "メンバ変数（文字列型）", "植物の名前"],
            ["height", "メンバ変数（整数型）", "高さ（cm）"],
            ["times", "メンバ変数（整数型）", "grow を呼び出した回数"],
            ["Plant(文字列型: s, 整数型: h)", "コンストラクタ", "name が s，height が h，times が 0 のインスタンスを生成する。"],
            ["grow(整数型: g)", "メソッド", "height に g を加え，times に 1 を加える。戻り値はない。"],
          ]}
        />
        <p>
          プログラムを読む前に、この表から「1つのインスタンスが何をもっているか（メンバ変数）」と「何ができるか（メソッド）」を読み取ります。
          試験要綱の出題範囲に「クラス」という言葉そのものはありませんが、このサイトの問題でも、連結リストや木を表すときなどにクラスを使っています。
        </p>
      </ArticleSection>

      <ArticleSection id="words" title="言葉の整理">
        <p>クラスのプログラムで出てくる言葉を、例題のクラス Plant に当てはめて整理します。</p>
        <ArticleTable
          caption="クラスのプログラムで出てくる言葉"
          head={["言葉", "意味", "例題では"]}
          rows={[
            ["クラス", "インスタンスの「設計図」。どんなメンバ変数とメソッドをもつかを決める", "Plant"],
            ["インスタンス", "クラスから作った1つ1つのもの。同じクラスから、いくつでも作れる", "トマトの Plant、バジルの Plant"],
            ["メンバ変数", "インスタンスがそれぞれもつ変数。インスタンスごとに別の値が入る", "name、height、times"],
            ["メソッド", "インスタンスに対して呼び出す手続・関数。「.」の左のインスタンスのメンバ変数を読み書きする", "grow"],
            ["コンストラクタ", "インスタンスを作るときに呼ばれ、メンバ変数の初めの値を決める。例題では、クラスと同じ名前で書いている", "Plant(\"トマト\", 5)"],
            ["参照", "変数に入っているのはインスタンスそのものではなく、「どのインスタンスか」を指す矢印", "p はトマトの Plant を指す"],
            ["未定義", "変数に値が入っていない状態。インスタンスを指していない変数のメンバ変数やメソッドは使えない", "Plant: s とだけ書いた s"],
          ]}
        />
        <p>
          いちばん大事なのは、<strong>メソッドの中の height は「.」の左のインスタンスの height</strong>だということです。
          p.grow(2) なら p が指すインスタンスの height が、q.grow(6) なら q が指すインスタンスの height が変わります。
        </p>
      </ArticleSection>

      <ArticleSection id="table" title="インスタンスごとの表の書き方">
        <p>
          ふつうのトレース表は「変数1つに列1つ」で書きますが、クラスのプログラムでは、それだけでは足りません。
          おすすめは、<strong>インスタンス1つを1つの箱</strong>にして、箱の中にメンバ変数の値を書き、変数からは<strong>矢印</strong>で箱を指す書き方です。
        </p>
        <Figure
          label="インスタンスの箱の図：p はトマトの箱、q はバジルの箱を指す"
          text={`p → [Plant ①]  name: "トマト"   height: 5   times: 0
q → [Plant ②]  name: "バジル"   height: 3   times: 0`}
        />
        <Bullets
          items={[
            "インスタンスを作る行（クラス名(…) を呼ぶ行）が来たら、新しい箱を1つ書き、①、② のように番号を付ける。",
            "箱の中には、コンストラクタと宣言の初めの値で決まったメンバ変数を書く。",
            "変数への代入では、矢印の先を書く（または書き直す）。箱そのものは複製しない。",
            "メソッドを呼ぶ行では、「.」の左の変数の矢印をたどり、その箱の中の値だけを書き直す。",
          ]}
        />
        <p>
          箱に番号を付けておくと、「p と r が同じ箱を指している」ような場面でも、表で取り違えずに済みます（あとの「よくある間違い」で使います）。
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="例題：2つのインスタンスを追う">
        <p>次の例題を、箱の表を書きながら解きます（この記事のために作った問題です）。</p>
        <div className="rounded-md border border-line p-4">
          <p className="mb-3">
            クラス Plant は，上の表のとおりである。次のプログラムの手続 main を呼び出したとき，出力される値を順に並べたものはどれか。
            ここで，1〜12行目は，このサイトの擬似言語を動かすページでクラス Plant を表すための書き方である。
          </p>
          <Program lines={PLANT_CLASS_PROGRAM} label="例題のプログラム（鉢植えのクラス Plant）" />
          <p className="mt-3">解答群　ア 8, 2, 9, 1　イ 12, 3, 12, 3　ウ 8, 3, 9, 3　エ 3, 2, 6, 1</p>
        </div>

        <h3 className="text-lg font-bold">手順1：インスタンスを作る行で、箱を書く</h3>
        <p>
          15行目の Plant(&quot;トマト&quot;, 5) で、1つ目の箱 ① ができます。4行目の宣言で times は 0 になり、コンストラクタ（6〜8行目）で name が &quot;トマト&quot;、height が 5 になります。
          p は ① を指します。16行目でも同じように、2つ目の箱 ②（バジル、3、0）ができ、q が ② を指します。
          同じクラスから作っても、① と ② は<strong>別の箱</strong>です。
        </p>

        <h3 className="text-lg font-bold">手順2：メソッドを呼ぶ行で、「.」の左の箱だけを書き直す</h3>
        <ArticleTable
          caption="例題の表（main の各行を実行したあとの、箱の中身）"
          head={["main の行", "① height", "① times", "② height", "② times"]}
          rows={[
            ["15：p ← Plant(\"トマト\", 5)", "5", "0", "（まだない）", "（まだない）"],
            ["16：q ← Plant(\"バジル\", 3)", "5", "0", "3", "0"],
            ["17：p.grow(2)", "7", "1", "3", "0"],
            ["18：q.grow(6)", "7", "1", "9", "1"],
            ["19：p.grow(1)", "8", "2", "9", "1"],
          ]}
        />
        <p>
          17行目の p.grow(2) では、p の矢印の先 ① の height に 2 を足し、① の times に 1 を足します。② は変わりません。
          18行目の q.grow(6) では、② だけが変わります。
        </p>
        <p>
          20行目で出力するのは、p.height（① の 8）、p.times（① の 2）、q.height（② の 9）、q.times（② の 1）です。<strong>答えはア</strong>です。
        </p>
        <p>
          メンバ変数を、すべてのインスタンスで共有する1つの変数（大域変数のようなもの）だと読むと、
          コンストラクタで上書きされた値に3回分を足して 12, 3, 12, 3（イ）を選んでしまいます。
          times だけを共有だと読むと 8, 3, 9, 3（ウ）、コンストラクタで height が決まることを見落として 0 から足すと 3, 2, 6, 1（エ）です。
        </p>
      </ArticleSection>

      <ArticleSection id="mistakes" title="よくある間違い">
        <p>クラスのプログラムでよくある間違いを挙げます。どれも、箱と矢印の表に書いておけば気づきやすい間違いです。</p>

        <h3 className="text-lg font-bold">1. 同じインスタンスを指す2つの変数を、別のものだと思う</h3>
        <p>例題の main の最後に、次の2行を足したとします。</p>
        <Program lines={["  Plant: r ← p", "  r.grow(5)"]} label="同じインスタンスを指す2つの変数の例" />
        <p>
          r ← p は、箱 ① を複製するのではなく、<strong>r の矢印も ① に向ける</strong>だけです。そのため r.grow(5) は ① を書き換え、
          p.height も 13（8 ＋ 5）、p.times も 3 になります。q が指す ② は 9 のままです。
        </p>
        <Figure
          label="p と r が同じ箱を指す図"
          text={`p ─┐
   ├→ [Plant ①]  name: "トマト"   height: 13   times: 3
r ─┘
q ──→ [Plant ②]  name: "バジル"   height: 9    times: 1`}
        />
        <p>代入の行が来たら、箱を増やすのではなく、矢印を書き足すと覚えておくと取り違えません。</p>

        <h3 className="text-lg font-bold">2. 未定義の変数のメソッドを呼ぶ</h3>
        <p>
          「Plant: s」と宣言しただけの s は、どの箱も指していない<strong>未定義</strong>です。この s に s.grow(1) と書くと、書き換える箱がないので、
          プログラムはその行で止まります（このサイトの擬似言語を動かすページでも、エラーになります）。
          連結リストのように参照をたどるプログラムでは、たどった先が未定義になっていないかを、if や while の条件で確かめていることが多いです。
          その条件がどこにあるかを探すと、プログラムが読みやすくなります。
        </p>

        <h3 className="text-lg font-bold">3. 初めの値が、どこで決まるかを見落とす</h3>
        <p>例題では、メンバ変数の初めの値が2つの場所で決まっています。</p>
        <ArticleTable
          caption="例題のメンバ変数の初めの値"
          head={["メンバ変数", "初めの値を決めるところ", "トマトの箱 ① では"]}
          rows={[
            ["name", "コンストラクタ（7行目 name ← s）", "\"トマト\""],
            ["height", "コンストラクタ（8行目 height ← h）", "5"],
            ["times", "宣言（4行目 ← 0）", "0"],
          ]}
        />
        <p>
          コンストラクタの引数は、<strong>書いた順に</strong>受け取ります。Plant(&quot;トマト&quot;, 5) なら s が &quot;トマト&quot;、h が 5 です。
          試験の問題では、この対応は表の説明（「name が s，height が h，times が 0 のインスタンスを生成する」など）に書かれているので、そこを先に読みます。
          また、4行目の「← 0」がなければ times は未定義のままで、12行目で未定義に 1 を足そうとしてエラーになります。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="擬似言語を動かすページで確かめる">
        <p>
          このサイトの
          <Link href="/playground" className={LINK}>
            擬似言語を動かすページ
          </Link>
          では、クラスを使ったプログラムも実行でき、出力と、実行した行ごとの変数の値（トレース表）が表示されます。ログインは要らず、無料で使えます。
          トレース表では、インスタンスは Plant{"{name: \"トマト\", height: 5, times: 0}"} のように、箱の中身が並んで表示されます。
        </p>
        <Bullets
          items={[
            "例題のプログラムをコピーして、プログラムの欄に貼り付ける（行番号はコピーされません）。",
            "「どれを実行するか」で main を選び、「実行する」を押す。",
            "トレース表の p と q を、自分の箱の表と見比べる。",
            "main の最後に「Plant: r ← p」「r.grow(5)」を足したり、4行目の「← 0」を消したりして、上の「よくある間違い」のとおりに結果が変わるかを見る。",
          ]}
        />
        <p>
          注意してほしいのは、1〜12行目の<strong>「クラス: Plant」から始まる書き方は、このサイトが決めたもので、IPA の記述形式にはありません</strong>。
          記述形式にクラスを宣言する決まりがないので、試験の問題文の表をそのまま字下げして並べた形にしています。
          メソッドとコンストラクタの中では、自分のメンバ変数を名前だけ（height など）で読み書きできます。
          また、クラスの<strong>継承</strong>（あるクラスを引き継いで別のクラスを作ること）は、このページでは実行できません。
        </p>
        <p>
          試験の形の問題では、
          <Link href="/q" className={LINK}>
            今日の1問
          </Link>
          （ログインなしで1問ずつ解けます）や、分野と難易度を選んで解ける
          <Link href="/single" className={LINK}>
            1問ずつ
          </Link>
          （ログインして使います。無料）が使えます。1問ずつで細かい分野の「クラス・オブジェクト」を選ぶと、クラスを使う問題をまとめて練習できます。
        </p>
        <ArticleCta title="読み方に慣れたら、本番と同じ形式で解いてみる" href="/sets/mock-01" label="模擬試験 第1回を解く（無料）">
          <p>
            このサイトの模擬試験は、本番と同じ20問（アルゴリズムとプログラミング16問・情報セキュリティ4問）・100分です。解答画面は、本番に近い形式で練習するためのものです。
            すべて無料で、第1〜3回は会員登録をしなくても解けます。全問に解説があります。
          </p>
        </ArticleCta>
        <p className="text-sm text-sub">
          クラスのインスタンスをつないだ連結リストの読み方は
          <Link href="/articles/kamoku-b-data-structures" className={LINK}>
            スタック・キュー・連結リストの記事
          </Link>
          、二分木やグラフを配列で表す問題の読み方は
          <Link href="/articles/kamoku-b-tree-graph" className={LINK}>
            二分木・グラフの読み方の記事
          </Link>
          、擬似言語の記号の決まりは
          <Link href="/articles/kamoku-b-pseudocode" className={LINK}>
            擬似言語の読み方の記事
          </Link>
          で説明しています。
        </p>
      </ArticleSection>
    </ArticlePage>
  );
}
