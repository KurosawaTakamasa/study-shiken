/*
  ================================================================
  PhraseWrap：短い日本語を、文節の切れ目（区切りのいいところ）で折り返す部品
  ================================================================
  2026-12-16 開発者の依頼「文字が変なところで折り返されているのが気になる。区切りのいいところで折り返すようにして」。
  入口の「試験を選ぶ」の小さなカードで、「AWS 認定 ソリューションアーキ／テクト」「本番と同じ65問・90分の模／擬試験」
  のように、語の途中で折れていた（Mac の Safari など、CSS の word-break: auto-phrase に対応していないブラウザ）。

  ■ しくみ
    1. サーバーで HTML を作るときに、BudouX（ブドウエックス。Google の、日本語の文節の切れ目を見つけるしくみ）で
       文を文節に分ける（例：「本番と同じ65問・90分の模擬試験」→「本番と」「同じ」「65問・」「90分の」「模擬試験」）
    2. 文節と文節の間に <wbr>（「ここなら折り返してよい」という HTML の印。目には見えない）を入れる
    3. 文字の並び全体を word-break: keep-all（語の途中では折り返さない）にする。
       すると、折り返すのは <wbr> と空白の位置だけ ＝ 文節の切れ目だけになる
    4. ただし、1つの文節がカードの幅より長いとき（「クラウドプラクティショナー」の13文字など）は、
       はみ出さないように overflow-wrap: anywhere で、その文節の中でも折り返せるようにしておく

  ■ ほかの方法との違い
    ・CSS の word-break: auto-phrase … Chrome・Edge だけ。Safari・Firefox では効かない
    ・JpPhrase.tsx（iPhone の Safari 向け）… ブラウザで後から文字に印を入れる。スマホの幅（640px 未満）だけで動く
    この部品はサーバーで作るので、どのブラウザ・どの幅でも同じに折り返し、ブラウザで JavaScript も動かさない。
    文字を書きかえず、要素（<wbr>）を足すだけなので、コピーしたときに見えない文字が入ることもない。

  ■ 使うところ
    見出し・カードの名前・一言など、短い文字だけ。長い文（問題文・解説）は、ふつうの本と同じように
    どの文字の間でも折り返すほうが読みやすい（JpPhrase.tsx の「短い文字だけにする理由」）。

  "use client" を付けていないので、サーバーで HTML を作る部品の中で使う（BudouX はブラウザには送られない）。
*/

import { Fragment } from "react";

import { Parser, jaModel } from "budoux";

/** 日本語のモデルで文節に分ける道具（1回作れば使い回せるので、ファイルを読み込んだときに1つだけ作る） */
const parser = new Parser(jaModel);

/**
 * 文を文節の並びにする（テストで中身を確かめるために、部品とは別に出しておく）。
 *
 * @param text 文（例："本番と同じ65問・90分の模擬試験"）
 * @returns 文節の並び（つなげると、もとの文と同じになる）
 */
export function phrasesOf(text: string): string[] {
  return parser.parse(text);
}

/**
 * 短い日本語を、文節の切れ目で折り返す。
 *
 * @param props.text 文
 * @param props.className 外側の <span> に付けるクラス（文字の大きさ・色など）
 * @returns 文節の間に <wbr> を入れた <span>
 */
export function PhraseWrap({ text, className }: { text: string; className?: string }) {
  const phrases = phrasesOf(text);
  return (
    // keep-all ＝ 語の途中で折り返さない。anywhere ＝ ただし幅より長い語は、はみ出さないように中で折り返す
    // （クラスではなく style にしているのは、この部品を使うどのアプリでも、Tailwind の設定に関係なく効くようにするため）
    <span className={className} style={{ wordBreak: "keep-all", overflowWrap: "anywhere" }}>
      {phrases.map((p, i) => (
        // 同じ文節が2回出ることもあるので、key には並びの番号を使う（並びは変わらないので問題ない）
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {p}
        </Fragment>
      ))}
    </span>
  );
}
