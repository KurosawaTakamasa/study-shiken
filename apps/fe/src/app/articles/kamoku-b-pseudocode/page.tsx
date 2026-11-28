/*
  ================================================================
  /articles/kamoku-b-pseudocode：記事「科目Bの擬似言語の読み方」
  ================================================================
  科目Bのプログラムが書かれている「擬似言語」の記号と書き方を、早見表と「間違えやすい読み方」で説明する記事です。
  記事の中の枠で囲んだプログラムは、このサイトの /playground（擬似言語を動かすページ）に貼り付けて、そのまま動かせます
  （値を見るための「〜を出力する」の行も含めて、1行も足さずに動くように書いています）。

  ■ 書いてあることの根拠と、書いていないこと
    - 記号と書き方の決まりは、docs/research/fe-kamoku-b-facts-2026-11-14.md の「6. 擬似言語の記述形式」
      （IPA「試験で使用する情報技術に関する用語・プログラム言語など Ver.5.1」の別紙2）にあることだけを書いています。
    - 「配列の要素番号は1から始まる」は、記述形式には書かれていません（問題ごとの注記で決まります）。
      本文でも、記述形式の決まりではないと分かるように書いています。
    - 記述形式の表にない書き方は、記述形式の決まりではないと分かるように、最初に使うところで説明しています。
        「dataの要素数」… 例題の問題文の中で意味を説明
        「〜を出力する」… 最初に使う章（「普段のプログラム言語と違うところ」）の冒頭で、「この記事で値を表示するための書き方」と説明
        「○整数型: 関数名(…)」と return … 例題の「読む順番」で、「実際の問題でよく使われる書き方」と説明
      本番の問題でも、こうした書き方は問題文の中で説明される、という書き方にしています（記述形式の前提
      「各問題文中に注記がない限り」と、for の制御記述は「各問題の中で示される」による）。
    - 本番の CBT の画面の細かい操作は、IPA の公式資料で確かめられないので書いていません。
    - 2026-11-21：「普段のプログラム言語と違うところ」の6.（二次元配列）の後ろに二分木・グラフの記事へのリンクを、
      7.「.」の説明（記述形式の演算子の表と、クラスを宣言する決まりがないこと）とクラスの記事へのリンクを足しました。
      7. にはプログラムの例を付けていません（例を足すときは、ほかの例と同じく、実行して結果を確かめてから書きます）。
    - 2026-11-25：「読めるようになる練習の順番」に、探索・整列・再帰・スタックとキューの記事へのリンクの段落を足しました（SEO の内部リンク）。

  ■ 例題について
    - 例題・短い例のプログラムは、すべてこの記事のために新しく作ったものです。
      問題プール（content/questions/）・配信専用の問題（content/sns/）・IPA の公開問題やサンプル問題は写していません
      （記事はだれでも読めるので、問題プールの問題を載せると、模擬試験の正解が解く前に分かってしまうためです）。
    - 最初の下書きの例題（「1つ前の要素より大きい要素を数える」countUp）は、問題プールの alg-0063
      （模擬試験 第7回）とほぼ同じだったので、2026-11-18 に「3の倍数と偶数で足す点数が変わる」bonus に作り直しました。
      作り直したあと、content/questions/body・content/sns（body・post・bodies.generated.json）を
      関数名（bonus）・主な式（mod 3 ＝ 0 / mod 3 = 0、elseif と mod の組合せ）で grep して、
      同じ形の問題がないことを確かめました（elseif と mod を組み合わせた問題は alg-0009「うるう年の判定」だけで、
      1つの整数を判定する別の問題です）。
    - どのプログラムも、実行エンジン（shared/pseudo/ の runPseudo）で動かして、本文に書いた結果と、
      トレース表の値が合うことを 2026-11-18 に確かめました。
      例：例題の bonus({4, 6, 9, 10, 7}) の戻り値は 6。
          条件の順を逆に読むと 5（選択肢ア）、elseif を2つの if と読むと 7（選択肢ウ）になることも、プログラムを書き換えて確かめました。
          while 版は 0、do … while 版は －1、「true or false and false」は true、m[2, 1] は 4、m[1, 3] は 3。

  ■ 句読点
    記事の本文は、画面の文言と同じ「、」「。」です。問題文を引用する形のところ（例題の問題文）だけ「，」「。」にしています。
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
import { Notice } from "@/components/ui/Card";
import { articleMetadata } from "@/lib/articles";

/** この記事の名前（URL と、src/lib/articles.ts の一覧で使う） */
const SLUG = "kamoku-b-pseudocode";

// 題名・説明・正規の URL・SNS のカード（src/lib/articles.ts）
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 目次（下の ArticleSection の id・見出しと同じものを書く） */
const TOC: TocItem[] = [
  { id: "what", title: "擬似言語とは" },
  { id: "cheatsheet", title: "記号と書き方の早見表" },
  { id: "pitfalls", title: "普段のプログラム言語と違うところ" },
  { id: "notes", title: "問題文の「注記」で決まること" },
  { id: "example", title: "短い問題で読んでみる" },
  { id: "practice", title: "読めるようになる練習の順番" },
];

/** 出典（IPA の公式資料） */
const SOURCES: Source[] = [
  {
    label: "IPA 試験で使用する情報技術に関する用語・プログラム言語など Ver.5.1（別紙2 擬似言語の記述形式）",
    url: "https://www.ipa.go.jp/shiken/syllabus/doe3um0000002djj-att/shiken_yougo_ver5_1.pdf",
  },
  {
    label: "IPA 試験要綱 Ver.5.6（科目B 試験の出題範囲）",
    url: "https://www.ipa.go.jp/shiken/syllabus/rcu1hd00000141gq-att/youkou_ver5_6.pdf",
  },
  {
    label: "IPA 基本情報技術者試験・情報セキュリティマネジメント試験の制度変更（2022年4月25日）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2022/20220425.html",
  },
  {
    label: "IPA 科目B サンプル問題（20問）セット",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2022/gmcbt80000007cfs-att/fe_kamoku_b_set_sample_qs.pdf",
  },
  { label: "IPA 公開問題（情報セキュリティマネジメント試験・基本情報技術者試験）", url: "https://www.ipa.go.jp/shiken/mondai-kaiotu/sg_fe/koukai/index.html" },
];

/*
  例題のプログラム。
  1行ずつの配列にしておき、表示するときに改行でつなぎます。
  行番号を付けて表示するので、トレース表の「行」と見比べられます。
  /playground に貼り付けたときに同じ結果になるよう、記号は記述形式と同じ全角（＞ ＋ － など）で書いています。
*/
const EXAMPLE_LINES = [
  "○整数型: bonus(整数型の配列: data)",
  "  整数型: s ← 0",
  "  整数型: i",
  "  for (i を 1 から dataの要素数 まで 1 ずつ増やす)",
  "    if (data[i] mod 3 ＝ 0)",
  "      s ← s ＋ 2",
  "    elseif (data[i] mod 2 ＝ 0)",
  "      s ← s ＋ 1",
  "    endif",
  "  endfor",
  "  return s",
];

/**
 * 記事の中のプログラムを表示する部品。
 * スマホ幅で長い行が入りきらないときは、この枠の中だけ横にスクロールします（ページ全体が横に動かないように）。
 * tabIndex={0}・role="group"・aria-label は、キーボードでも枠を選んでスクロールでき、
 * 読み上げソフトに「ここはプログラムのまとまり」と伝えるためのものです（src/components/question/BlockView.tsx の code と同じ理由）。
 *
 * @param props.label 何のプログラムか（読み上げソフト向けの名前）
 * @param props.lines プログラムの行
 * @param props.numbered true なら、行の左に行番号を付ける（トレース表と見比べるため）
 *
 * ■ 行番号は、プログラムの文字に入れない
 *   行番号は、文字の中に「 1  ○整数型: …」のように書き込まず、別の span にして、
 *   select-none（文字を選べなくする指定）と aria-hidden（読み上げソフトに読ませない指定）を付けています。
 *   こうすると、プログラムをなぞってコピーしたときに行番号が入らず、/playground にそのまま貼り付けて実行できます
 *   （記事の冒頭で「そのまま実行できます」と案内しているため。kamoku-b-trace の Program 部品と同じしくみ）。
 */
function Code({ label, lines, numbered = false }: { label: string; lines: string[]; numbered?: boolean }) {
  return (
    <pre
      className="overflow-x-auto rounded-md border border-line bg-bg p-3 font-mono text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      tabIndex={0}
      role="group"
      aria-label={label}
    >
      {numbered
        ? lines.map((line, i) => (
            // key ＝ React が行を見分けるための印。行は並べ替えないので、番号を使ってよい。
            // block ＝ 1行ずつ別の行として表示する（span はふつう横に並ぶため）
            <span key={i} className="block">
              {/* w-6・text-right ＝ 番号の幅をそろえて右に寄せ、2桁の番号でもプログラムの字下げがずれないようにする */}
              <span aria-hidden="true" className="mr-3 inline-block w-6 select-none text-right text-sub">
                {i + 1}
              </span>
              {line}
            </span>
          ))
        : lines.join("\n")}
    </pre>
  );
}

/** 記事「科目Bの擬似言語の読み方」のページ */
export default function KamokuBPseudocodeArticle() {
  return (
    <ArticlePage slug={SLUG} toc={TOC} sources={SOURCES} checked="2026年11月14日">
      <p>
        基本情報技術者試験の科目Bでは、プログラムが「擬似言語」という試験のための書き方で出題されます。
        この記事では、擬似言語の記号と書き方を早見表にまとめ、普段のプログラム言語に慣れた人ほど読み違えやすいところを、短い例で説明します。
      </p>

      {/* トップの案内：記事を読みながら、手を動かせる場所へ */}
      <Notice kind="info" title="読みながら動かしてみる">
        <p className="text-sm">
          この記事の枠で囲んだプログラムは、どれも
          <Link href="/playground" className={LINK}>
            擬似言語を動かすページ
          </Link>
          に貼り付けて、そのまま実行できます（無料・ログイン不要）。問題で練習したいときは、5問の
          <Link href="/practice" className={LINK}>
            練習セット
          </Link>
          か、本番と同じ20問の
          <Link href="/mock" className={LINK}>
            模擬試験
          </Link>
          をどうぞ。
        </p>
      </Notice>

      <ArticleSection id="what" title="擬似言語とは">
        <p>
          擬似言語は、C や Java、Python のような実際のプログラム言語ではなく、試験の問題を書くために決められた書き方です。
          試験要綱の科目Bの出題範囲には、「基本情報技術者試験では擬似言語を扱う」と書かれています。
        </p>
        <p>
          以前の午後試験では、C・Java・Python などの言語を選んで解く問題がありましたが、2023年4月からの今の形式では、
          プログラムの問題は<strong>擬似言語に統一</strong>されました。どの言語を勉強してきた人も、同じ書き方のプログラムを読むことになります。
        </p>
        <p>
          書き方の決まりは、IPA が「擬似言語の記述形式」として公開しています。同じ表は、IPA のサンプル問題・公開問題の冊子の2ページ目にも載っています。
          ただし、記述形式は「各問題文中に注記がない限り」適用される、とされています。つまり、
          <strong>問題文に注記があれば、そちらが優先</strong>されます（くわしくは
          <a href="#notes" className={LINK}>
            「注記」の章
          </a>
          で説明します）。
        </p>
      </ArticleSection>

      <ArticleSection id="cheatsheet" title="記号と書き方の早見表">
        <p>IPA の「擬似言語の記述形式」にある書き方を、表にまとめました。</p>
        <ArticleTable
          caption="擬似言語の書き方（IPA の記述形式から）"
          head={["書き方", "意味"]}
          rows={[
            ["○手続名又は関数名", "手続・関数の宣言（行の先頭の「○」が目印）"],
            ["型名: 変数名", "変数の宣言"],
            ["/* 注釈 */　// 注釈", "注釈（プログラムの動きには関係しない説明）"],
            ["変数名 ← 式", "代入（右の式の値を、左の変数に入れる）"],
            ["手続名又は関数名(引数, …)", "手続・関数の呼出し"],
            ["if (条件式1) … elseif (条件式2) … else … endif", "選択処理。上から順に条件式を調べ、最初に真になったところの処理だけを実行する"],
            ["while (条件式) … endwhile", "前判定の繰返し。条件式が真の間、くり返す"],
            ["do … while (条件式)", "後判定の繰返し。処理をしてから条件式を調べ、真の間くり返す"],
            ["for (制御記述) … endfor", "制御記述に従ってくり返す。制御記述の書き方は、問題ごとに示される"],
            ["配列名[要素番号]", "配列の要素。二次元配列は [行番号, 列番号] の順"],
            ["{ 1, 2, 3 }", "配列の内容。二次元配列は、内側の { } が1行分"],
            ["true　false", "論理型の定数（真と偽）"],
            ["未定義", "変数に値が入っていない状態"],
          ]}
        />
        <p>演算子には優先順位があります。上の段ほど先に計算されます。</p>
        <ArticleTable
          caption="演算子の優先順位（高い順）"
          head={["順位", "演算子", "説明"]}
          rows={[
            ["1（高い）", "( )　.", "かっこ、メンバ変数・メソッドへのアクセス"],
            ["2", "not　＋　－（単項）", "否定と、符号の ＋ －"],
            ["3", "mod　×　÷", "乗除（mod は割り算の余り）"],
            ["4", "＋　－", "加減"],
            ["5", "≠　≦　≧　＜　＝　＞", "関係（比べる）"],
            ["6", "and", "論理積（かつ）"],
            ["7（低い）", "or", "論理和（または）"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="pitfalls" title="普段のプログラム言語と違うところ">
        <p>
          早見表を覚えても、読むときに普段の言語のくせが出ると、値を読み違えます。よくある読み違いを、短い例で見ていきます。
          結果は、どれも擬似言語を動かすページで実行して確かめたものです。
        </p>
        <p>
          例の中の「〜を出力する」は、この記事で値を表示するために使っている書き方です。IPA の記述形式の決まりではなく、
          実際の問題では、こうした書き方は問題ごとに説明されます（擬似言語を動かすページでは、この書き方で値を表示できます）。
        </p>

        <h3 className="font-bold">1. 「←」は代入、「＝」は比較</h3>
        <p>
          多くの言語では「=」が代入、「==」が比較です。擬似言語では、代入は「←」、比較は「＝」です。
          「≠」（等しくない）も、記号のまま読みます。
        </p>
        <Code
          label="代入と比較の例"
          lines={["整数型: x ← 3", "if (x ＝ 3)", "  x ← x ＋ 1", "endif", "x を出力する"]}
        />
        <p>
          2行目の「x ＝ 3」は「x に 3 を入れる」ではなく、「x が 3 と等しいか」を調べる式です。等しいので3行目が実行され、x は 4 になります。
        </p>

        <h3 className="font-bold">2. mod は ＋ より先に計算される</h3>
        <p>
          mod（割り算の余り）は、× ÷ と同じ段にあり、＋ － より先に計算されます。
        </p>
        <Code
          label="演算子の優先順位の例"
          lines={["整数型: a ← 7", "整数型: b ← a ＋ 5 mod 3", "整数型: c ← (a ＋ 5) mod 3", "b を出力する", "c を出力する"]}
        />
        <p>
          b は、先に「5 mod 3」（＝ 2）を計算してから 7 を足すので <strong>9</strong> です。
          「7 ＋ 5」を先に計算したいときは、c のようにかっこが付いています（12 を 3 で割った余りなので、c は <strong>0</strong>）。
        </p>

        <h3 className="font-bold">3. and は or より先に計算される</h3>
        <p>
          条件式に and と or がまざっているときは、and が先です。「true or false and false」は、
          「false and false」（＝ false）を先に計算するので、全体は「true or false」で <strong>true</strong> になります。
          左から順に「(true or false) and false」と読むと false になり、結果が逆になります。
        </p>
        <Code label="and と or の例" lines={["論理型: z ← true or false and false", "z を出力する"]} />

        <h3 className="font-bold">4. elseif は「最初に真になったところ」だけ</h3>
        <Code
          label="選択処理の例"
          lines={[
            "整数型: ten ← 85",
            "if (ten ≧ 60)",
            '  "合格" を出力する',
            "elseif (ten ≧ 80)",
            '  "優秀" を出力する',
            "else",
            '  "不合格" を出力する',
            "endif",
          ]}
        />
        <p>
          ten は 85 なので、「ten ≧ 80」も真です。それでも、出力されるのは「合格」だけです。
          上から順に調べて、最初の「ten ≧ 60」が真になった時点で、そこの処理だけを実行し、残りは調べません。
          条件の<strong>並び順</strong>が結果を決める、という読み方が大切です。
        </p>

        <h3 className="font-bold">5. while と do … while の違い</h3>
        <p>
          while は、くり返す前に条件式を調べます（前判定）。do … while は、処理をしてから調べます（後判定）。
          そのため、<strong>最初から条件が偽のとき</strong>に違いが出ます。
        </p>
        <Code
          label="while の例"
          lines={["整数型: n ← 0", "while (n ＞ 0)", "  n ← n － 1", "endwhile", "n を出力する"]}
        />
        <Code
          label="do … while の例"
          lines={["整数型: n ← 0", "do", "  n ← n － 1", "while (n ＞ 0)", "n を出力する"]}
        />
        <ArticleTable
          caption="n ← 0 から始めたときの違い"
          head={["書き方", "終わったときの n"]}
          rows={[
            ["while", "0（1回も実行しない）"],
            ["do … while", "－1（1回は実行する）"],
          ]}
        />

        <h3 className="font-bold">6. 二次元配列は [行, 列] の順</h3>
        <Code
          label="二次元配列の例"
          lines={["整数型の二次元配列: m ← {{1, 2, 3}, {4, 5, 6}}", "m[2, 1] を出力する", "m[1, 3] を出力する"]}
        />
        <p>
          内側の {"{ }"} が1行分なので、m は2行3列です。要素番号が1から始まる場合、m[2, 1] は「2行目の1列目」で <strong>4</strong>、
          m[1, 3] は「1行目の3列目」で <strong>3</strong> です。行と列を逆に読むと、別の値になります。
        </p>
        <p>
          二次元配列は、グラフの頂点どうしのつながり（隣接行列）を表すのにもよく使われます。その読み方は
          <Link href="/articles/kamoku-b-tree-graph" className={LINK}>
            二分木・グラフの読み方の記事
          </Link>
          で説明しています。
        </p>

        <h3 className="font-bold">7. 「.」は、インスタンスのメンバ変数・メソッド</h3>
        <p>
          早見表のとおり、「.」はメンバ変数・メソッドへのアクセスを表し、優先順位はかっこと同じいちばん高い段です。
          p.height や q.grow(6) のように、「.」の左には、クラスから作ったインスタンスを指す変数が来ます。
          記述形式にはクラスを宣言する書き方の決まりがないので、クラスの中身（どんなメンバ変数・メソッドがあるか）は、問題文の表や文章で説明されます。
          読み方は
          <Link href="/articles/kamoku-b-class" className={LINK}>
            クラス（オブジェクト指向）の読み方の記事
          </Link>
          で説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="notes" title="問題文の「注記」で決まること">
        <p>
          記述形式の表だけでは決まらないことがあります。そうしたことは、問題文の中で説明されます。読み落とすと、プログラムを正しく追っても答えがずれます。
        </p>
        <Bullets
          items={[
            <>
              <strong>配列の要素番号がいくつから始まるか。</strong>
              記述形式には決まりがありません。IPA のサンプル問題・公開問題では、多くの問題で、問題文に「配列の要素番号は1から始まる」と書かれています。
            </>,
            <>
              <strong>for の制御記述の書き方。</strong>
              記述形式では「制御記述の書き方は各問題の中で示される」とされています。
            </>,
            <>
              <strong>問題ごとの関数や書き方。</strong>
              配列の要素の数を表す書き方など、記述形式の表にない書き方が出てきたら、問題文の説明を読んで意味を確かめます（下の例題でも、問題文の中で説明しています）。
            </>,
          ]}
        />
        <p>要素番号の始まりで、同じプログラムの結果がどれだけ変わるかを見てみます。</p>
        <Code label="要素番号の始まりで結果が変わる例" lines={["整数型の配列: data ← {10, 20, 30}", "data[2] を出力する"]} />
        <ArticleTable
          caption="data[2] の値"
          head={["注記", "data[2] が指す要素", "出力"]}
          rows={[
            ["要素番号は1から始まる", "2番目の要素", "20"],
            ["要素番号は0から始まる", "3番目の要素", "30"],
          ]}
        />
        <p>
          問題を読むときは、プログラムより先に問題文の注記を確かめる習慣をつけておくと安心です。
          擬似言語を動かすページでも、要素番号の始まり（1 か 0）を選んで実行できます。
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="短い問題で読んでみる">
        <p>ここまでの読み方を使って、この記事のために作った短い問題を1問解いてみます。</p>
        <div className="rounded-md border border-line p-4">
          <p className="font-bold">例題</p>
          <p className="mt-2">
            次の関数 bonus は，整数型の配列 data を受け取り，要素ごとに決まった点数を足していって，その合計を返す。
            bonus(&#123;4, 6, 9, 10, 7&#125;) の戻り値として正しいものはどれか。
            ここで，配列の要素番号は1から始まり，dataの要素数は配列 data の要素の数を表す。
          </p>
          <div className="mt-3">
            <Code label="例題のプログラム" lines={EXAMPLE_LINES} numbered />
          </div>
          <p className="mt-3">解答群　ア　5　　イ　6　　ウ　7　　エ　8</p>
        </div>

        <h3 className="font-bold">読む順番</h3>
        <Bullets
          items={[
            "1行目と11行目：「○整数型: bonus(整数型の配列: data)」は、整数型の配列 data を受け取って、整数型の値を返す関数の宣言です。最後の「return s」は、s の値を返して関数を終えます（どちらも記述形式の表にはありませんが、実際の問題でよく使われる書き方です）。",
            "問題文の注記：要素番号は1から。dataの要素数は 5。",
            "4行目の for：i は 1 から 5 まで。要素を1つずつ、全部調べます。",
            "5行目の if：mod は ＝ より先に計算されるので、「data[i] mod 3 ＝ 0」は「data[i] を 3 で割った余りが 0」、つまり3の倍数かどうかを調べる式です。真なら2点を足します。",
            "7行目の elseif：5行目が偽のときだけ調べます。偶数なら1点を足します。3の倍数で偶数でもある数（6 など）は、5行目で真になるので2点だけで、1点は足しません。",
            "どちらにも当てはまらない数（7 など）には、何も足しません（else がないため）。",
          ]}
        />
        <p>この関数は、「3の倍数は2点、3の倍数でない偶数は1点」として合計しています。i の値ごとに追った表（トレース表）は、次のとおりです。</p>
        <ArticleTable
          caption="bonus({4, 6, 9, 10, 7}) のトレース表"
          head={["i", "data[i]", "3の倍数か（5行目）", "偶数か（7行目）", "s（その回の後）"]}
          rows={[
            ["1", "4", "偽", "真", "1"],
            ["2", "6", "真", "（調べない）", "3"],
            ["3", "9", "真", "（調べない）", "5"],
            ["4", "10", "偽", "真", "6"],
            ["5", "7", "偽", "偽", "6"],
          ]}
        />
        <p>
          i が 6 になると繰返しが終わり、s の値 6 を返します。答えは<strong>イ（6）</strong>です。
        </p>
        <p>
          分かれ目は、i ＝ 2 の「6」です。6 は3の倍数で、偶数でもあります。elseif を2つの別々の if のように読んで、2点と1点の両方を足すと 7（ウ）になります。
          偶数かどうかを先に調べると読み違えると、6 が1点になって 5（ア）になります。
          上の「4. elseif は『最初に真になったところ』だけ」と同じで、<strong>条件の並び順</strong>と、<strong>両方の条件に当てはまる値</strong>のところは、特にていねいに追うのがおすすめです。
        </p>
        <p>
          このプログラムは、
          <Link href="/playground" className={LINK}>
            擬似言語を動かすページ
          </Link>
          に貼り付けると、そのまま実行できます。関数に bonus を選び、引数に「{"{4, 6, 9, 10, 7}"}」と入れて実行すると、戻り値と、行ごとの変数の値（トレース表）が表示されます。
          7行目の elseif を「endif」と「if」の2行に分けて（2つの if にして）、結果が 7 に変わることも確かめてみてください。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="読めるようになる練習の順番">
        <p>擬似言語は、書き方を覚えるだけでは読めるようになりません。おすすめの順番は、次のとおりです。</p>
        <Bullets
          items={[
            <>
              早見表を見ながら、短いプログラムを
              <Link href="/playground" className={LINK}>
                擬似言語を動かすページ
              </Link>
              で動かす。結果を予想してから実行し、トレース表と自分の予想を比べる。
            </>,
            "紙の上で、変数の値を表に書きながら追う（トレース）。上の例題のように、繰返しの1回ごとに1行ずつ書く。",
            <>
              易しい問題から解く。ログインすると、
              <Link href="/single" className={LINK}>
                1問ずつモード
              </Link>
              で分野と難易度を選んで、1問ずつ解けます。
            </>,
            "慣れてきたら、時間を測ってセットで解く。",
          ]}
        />
        {/*
          よく出る処理の型の記事へのリンク（2026-11-25 の SEO の更新）。
          記号が読めるようになった人が次に読む記事として、分野ごとの記事へつなぎます。
          リンクの文字には、その分野で検索するときの語（二分探索・ソート・再帰・スタック）を入れています。
        */}
        <p>
          記号が読めるようになったら、よく出る処理の型を覚えると、問題を速く読めるようになります。
          <Link href="/articles/kamoku-b-search" className={LINK}>
            線形探索・二分探索の読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-sort" className={LINK}>
            整列（ソート）の読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-recursion" className={LINK}>
            再帰の読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-data-structures" className={LINK}>
            スタック・キュー・連結リストの読み方
          </Link>
          を、それぞれの記事で説明しています。
        </p>
        <ArticleCta title="まず5問、科目Bの練習セットを解いてみる" href="/practice" label="練習セットを解く（無料）">
          <p>
            練習セットは5問ずつのセットで、5問のうち4問がアルゴリズム（擬似言語のプログラム）、1問が情報セキュリティの問題です。すべて無料です。第1〜5回は会員登録をしなくても解けます。全問に解説があります。
          </p>
        </ArticleCta>
        <p className="text-sm text-sub">
          読めるようになったあと、プログラムの動きを表に書いて追う練習は
          <Link href="/articles/kamoku-b-trace" className={LINK}>
            科目Bのトレースのやり方
          </Link>
          、科目Bの形式や出題範囲については
          <Link href="/articles/kamoku-b-overview" className={LINK}>
            基本情報 科目Bとは？
          </Link>
          、時間の使い方については
          <Link href="/articles/kamoku-b-time-management" className={LINK}>
            科目Bの時間配分
          </Link>
          の記事で説明しています。
        </p>
      </ArticleSection>
    </ArticlePage>
  );
}
