/*
  ================================================================
  /playground：擬似言語を書いて、ブラウザの中だけで動かす画面
  ================================================================
  基本情報技術者試験 科目B の「擬似言語」で書いたプログラムを、その場で実行して、
  出力と、1行ごとの変数の値（トレース表）を見られるページです（docs/spec/03-features.md 10章）。
  Python のプログラムを擬似言語に訳す機能もあります（「Python から訳す」のタブ。PythonTranslator.tsx）。

  ■ このファイルの役割
    題名・説明（検索エンジン向けの metadata）、使い方、対応している書き方の一覧を、サーバー側で作ります。
    これらはだれが見ても同じ内容なので、サーバーコンポーネント（サーバーで HTML にする部品）です。
    プログラムを書く欄や「実行する」ボタンは、ブラウザで動かす必要があるので、
    ブラウザ側の部品（PlaygroundScreen。"use client" の付いたファイル）に任せます。

  ■ セキュリティ
    利用者が書いたプログラムは、サーバーには送りません。実行エンジン（shared/pseudo/）と、
    Python を訳す関数（shared/py2pseudo/）が、ブラウザの中で動きます。
    このページには、サーバーで利用者のプログラムを受け取る処理がありません。
    Python は訳すだけで、実行はしません（Python を動かすしくみは、このページに入っていません）。

  ■ 解説記事へのリンク
    ページの最後に、擬似言語の読み方とトレースのやり方の記事へのリンクを置きます（RelatedArticles。2026-11-21 の SEO の更新）。
    ここで動かしてみた人が、「記号の意味」や「トレース表の書き方」を続けて学べるようにするためです。

  ■ 料金
    だれでも無料で、回数の制限なく使えます（ログイン不要）。
    （2026-11-15 に作ったときは「無料は1日5回まで、有料会員は制限なし」でしたが、2026-11-16 に有料プランをやめたので、制限も外しました）
*/

import type { ReactNode } from "react";

import { PlaygroundScreen } from "./PlaygroundScreen";
import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/Card";
import { SITE_ORIGIN } from "@/lib/brand";
import { ORGANIZATION, publicPage } from "@/lib/seo";

/*
  題名・説明・正規の URL（src/lib/seo.ts）。
  検索でよく使われる言葉（「擬似言語 実行」「擬似言語 オンライン」「Python 擬似言語 変換」）を、題名と説明に入れています。

  2026-11-21：題名を短くしました。以前の題名は、後ろに付くサイト名（layout.tsx の title.template）と合わせて56字あり、
  検索結果では後ろが「…」で切れていたためです。今の題名は、サイト名と合わせて44字です（ビルドした HTML で確かめた）。
  説明文も、検索結果で切れにくい120字以内にしました（「実行できる・トレース表・Python から変換・無料・登録不要」は残す）。
  ページの見出し（h1）と、下の構造化データの name は、題名とは別のものなので変えていません。
*/
export const metadata = publicPage(
  "/playground",
  "擬似言語をオンラインで実行（科目B・トレース表つき）",
  "基本情報技術者試験 科目Bの擬似言語を、ブラウザの中で実行できます。1行ごとの変数の値をトレース表で確かめられ、Python のプログラムを擬似言語に変換することもできます。無料・登録不要です。",
);

/**
 * 対応している書き方の一覧（「何ができるか」と、その書き方の例）。
 * 例は、この画面のために書いたものです（問題プールのプログラムは載せません）。
 */
const SYNTAX_ROWS: { what: string; example: string }[] = [
  { what: "変数の宣言と代入", example: "整数型: x ← 3\n実数型: r\n文字列型: s ← \"abc\"\n論理型: f ← true" },
  { what: "計算", example: "a + b　a − b　a × b　a ÷ b　a mod b\na ÷ b の商（小数点以下を切り捨てた整数）" },
  { what: "比べる・組み合わせる", example: "＝　≠　＜　≦　＞　≧\nand　or　not" },
  { what: "選択", example: "if (条件)\n  処理\nelseif (条件)\n  処理\nelse\n  処理\nendif" },
  { what: "繰返し", example: "while (条件)\n  処理\nendwhile\n\ndo\n  処理\nwhile (条件)\n\nfor (i を 1 から 5 まで 1 ずつ増やす)\n  処理\nendfor" },
  { what: "配列", example: "整数型の配列: a ← {1, 2, 3}\na[1]　aの要素数\naの末尾 に 4 を追加する\n整数型の二次元配列: m ← {{1, 2}, {3, 4}}\nm[2, 1]　mの行数　mの列数" },
  { what: "手続・関数", example: "○整数型: twice(整数型: n)\n  return n × 2\n\n○show(整数型: n)\n  n を出力する" },
  { what: "大域変数", example: "大域: 整数型: total ← 0" },
  { what: "文字列", example: "sの文字数\ns の 2 文字目の文字" },
  { what: "未定義", example: "if (x が 未定義)\nif (x が 未定義でない)" },
  { what: "出力", example: "x を出力する\na と b をこの順にコンマ区切りで出力する" },
  // 「改行を出力する」があるプログラムは、改行するまで同じ行につなげて出力する（2026-12-13 に追加。alg-0252）
  { what: "空白と改行", example: '空白を出力する\n"*" を出力する\n改行を出力する' },
  { what: "注釈", example: "// 行の終わりまで\n/* 囲んだところ */" },
];

/**
 * 章（見出しと中身）。見出しと中身を aria-labelledby で結ぶ（読み上げソフトが、まとまりの名前を読めるように）。
 *
 * @param props.id 見出しの id
 * @param props.title 見出し
 * @param props.children 中身
 */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-8">
      <h2 id={id} className="section-title mb-2">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * 構造化データ（src/components/JsonLd.tsx）。
 * WebApplication ＝「ブラウザで使うアプリ」であることを、検索エンジンに伝える schema.org の型です。
 * offers の price: "0" と isAccessibleForFree で、無料で使えることを伝えます
 * （2026-11-16 からは、回数の制限もない）。
 * 値は、このファイルに書いた決まった文字だけです（利用者の入力は入れない）。
 */
const PLAYGROUND_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "擬似言語を動かす（基本情報技術者試験 科目B）",
  url: `${SITE_ORIGIN}/playground`,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "ja",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
  description:
    "基本情報技術者試験 科目Bの擬似言語を、ブラウザの中で実行できるページ。出力とトレース表が見られ、Python のプログラムを擬似言語に変換することもできる。",
  provider: ORGANIZATION, // 運営者は、どのページでも同じもの（src/lib/seo.ts）
};

/** 擬似言語を動かすページ */
export default function PlaygroundPage() {
  return (
    // 表（トレース表）が横に長くなるので、読むだけのページ（max-w-3xl）より少し広くする
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <JsonLd data={PLAYGROUND_JSON_LD} />
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "擬似言語を動かす", href: "/playground" },
        ]}
      />
      <PageHeader
        title="擬似言語を動かす"
        description="基本情報技術者試験 科目B の擬似言語で書いたプログラムを、ブラウザの中で実行できます。出力と、1行ごとの変数の値（トレース表）が見られます。Python のプログラムを、擬似言語に変換（翻訳）することもできます。"
      />

      <Section id="playground-howto" title="使い方">
        <ol className="list-decimal space-y-1 pl-6">
          <li>プログラムを書きます。見本のプログラムを選んで、書き換えてみることもできます。</li>
          <li>関数だけを書いたときは、どの関数を呼ぶかを選び、引数を入力します。</li>
          <li>「実行する」を押すと、出力・戻り値・トレース表が出ます。誤りがあれば、行番号つきで知らせます。</li>
        </ol>
        <p className="mt-3">
          Python を習ったことがあれば、「Python から訳す」のタブで、Python のプログラムを擬似言語に変換できます。
          左に Python、右に訳した擬似言語が並ぶので、同じ処理の書き方を見比べられます。訳した擬似言語は、そのまま実行の欄に入れて動かせます。
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-sm text-sub">
          <li>無料で、ログインなしで、何回でも使えます。</li>
          <li>書いたプログラムは、このブラウザの中だけで動きます。サーバーには送りません。</li>
          <li>
            IPA（独立行政法人情報処理推進機構）の公式のものではありません。IPA
            が公開している「擬似言語の記述形式」をもとに、このサイトが作ったものです。
          </li>
        </ul>
      </Section>

      <PlaygroundScreen />

      <div className="mt-8">
        <Section id="playground-syntax" title="対応している書き方">
          {/*
            details と summary ＝ 押すと開く・閉じる「折りたたみ」を作る HTML の要素。
            JavaScript なしで動き、キーボード（Enter・Space）でも開けます。
            一覧は長いので、最初は閉じておきます。
          */}
          <details className="rounded-lg border border-line bg-paper">
            <summary className="flex min-h-11 cursor-pointer items-center px-4 font-bold text-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel">
              書き方の一覧を開く
            </summary>
            <div className="border-t border-line p-4">
              <dl className="space-y-4">
                {SYNTAX_ROWS.map((row) => (
                  <div key={row.what}>
                    <dt className="font-bold">{row.what}</dt>
                    <dd>
                      {/*
                        例が横に入りきらないときは、この枠の中だけ横にスクロールします。
                        tabIndex={0}・role="group"・aria-label は、キーボードでも選んでスクロールでき、
                        読み上げソフトに何のまとまりかを伝えるためのものです（BlockView.tsx の code と同じ理由）。
                      */}
                      <pre
                        className="mt-1 overflow-x-auto rounded-md border border-line bg-bg p-3 font-mono text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                        tabIndex={0}
                        role="group"
                        aria-label={`${row.what}の書き方の例`}
                      >
                        {row.example}
                      </pre>
                    </dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-4 list-disc space-y-1 pl-6 text-sm">
                <li>配列の要素番号は、1 から始まるか 0 から始まるかを選べます（最初は 1 から）。</li>
                <li>
                  クラス（オブジェクト指向の書き方）も実行できます。プログラムの中で「クラス: 名前」と書き、その下に字下げして、
                  メンバ変数の宣言と、メソッド（○ で始まる手続）を書きます。クラスと同じ名前の手続が、コンストラクタ（インスタンスを作るときに動く手続）になります。
                  クラスの継承は「クラス: Dog（Animal を継承）」と書きます。親クラスのメンバ変数とメソッドを引き継ぎ、
                  同じ名前のメソッドを書くと上書きになります。親クラスのコンストラクタは「super(引数)」、親クラスのメソッドは
                  「super.名前(引数)」で呼べます（このサイトの決まりです。IPA の記述形式には、クラスの宣言・継承の書き方の決まりがありません）。
                </li>
                <li>
                  「2 の n 乗」「a の全ての要素を出力する」「r の末尾に w を連結した文字列」「a と b が同じインスタンスを参照している」、
                  クラスの名前に「型」を付けた宣言（Visitor型の配列）も読めます。かっこは全角（ ）でもかまいません。
                  はじめから使える関数に、toInt（数字の文字列を整数に）・isDigit（数字かどうか）・substr(s, i, k)（i 文字目から k 文字）もあります。
                </li>
                <li>「空白を出力する」「改行を出力する」は、まだ実行できません。</li>
                <li>
                  問題を解いたあとの解説にある「このプログラムを『擬似言語を動かす』で実行する」から、その問題のプログラムを入れた状態でこの画面を開けます。
                </li>
                <li>終わらない繰返しや、終わらない再帰は、途中で止めてお知らせします。</li>
              </ul>
            </div>
          </details>
        </Section>
      </div>

      <RelatedArticles
        heading="擬似言語の読み方を学ぶ"
        lead="記号の意味やトレース表の書き方は、解説記事で説明しています。"
        slugs={["kamoku-b-pseudocode", "kamoku-b-trace"]}
      />
    </main>
  );
}
