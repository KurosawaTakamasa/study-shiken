/*
  ================================================================
  擬似言語を動かす画面（/playground）：見本のプログラム
  ================================================================
  画面の「見本のプログラム」で選べる、短いプログラムの一覧です。
  初めての人が、何も書かなくても「実行する」を押して、出力とトレース表を見られるようにするためのものです。

  ■ 決まり
    ・ここのプログラムは、すべてこの画面のために新しく考えたものです。
      問題プール（content/questions/）や配信専用の問題（content/sns/）のプログラムは写しません。
      この画面はだれでも見られるので、問題のプログラムを載せると、解く前に中身が分かってしまうためです。
    ・書き方は、IPA の「擬似言語の記述形式」に合わせます（配列の要素番号は 1 から）。
    ・どの見本も、実行エンジン（shared/pseudo/）で期待どおりに動くことを、
      単体テスト（playground-samples.test.ts）で確かめています。

  ■ 見本を足すとき
    下の PLAYGROUND_SAMPLES に1件足し、テストに期待する結果を1つ足します。
*/

/** 見本のプログラム1つ分 */
export type PlaygroundSample = {
  /** 見分けるための名前（英小文字とハイフン。<select> の value に使う） */
  id: string;
  /** 画面の選択肢に出す題名 */
  title: string;
  /** プログラム（行の配列ではなく、改行でつないだ1つの文字列） */
  source: string;
  /**
   * 最初に呼ぶ手続・関数の名前。null なら、手続・関数の外に書いた文を上から順に実行する。
   * 関数だけを書いた見本では、どの関数を、どんな引数で呼ぶかを決めておく必要があるため。
   */
  entry: string | null;
  /** entry を呼ぶときの引数（画面の入力欄に入れる文字列。例：`36, 24`）。引数がなければ空文字 */
  args: string;
};

/**
 * 行の並びを、改行でつないで1つの文字列にする。
 * プログラムを1行ずつ書けるようにして、このファイルを読みやすくするための関数です。
 */
function lines(...rows: string[]): string {
  return rows.join("\n");
}

/** 見本のプログラムの一覧（画面には、この順に並ぶ。先頭が、最初に開いたときのプログラム） */
export const PLAYGROUND_SAMPLES: PlaygroundSample[] = [
  {
    id: "sum",
    title: "合計と平均を求める（for）",
    source: lines(
      "// 4回の小テストの点数の、合計と平均を求めます",
      "整数型の配列: tensu ← {72, 85, 64, 90}",
      "整数型: i, gokei ← 0",
      "for (i を 1 から tensuの要素数 まで 1 ずつ増やす)",
      "  gokei ← gokei + tensu[i]",
      "endfor",
      "gokei を出力する",
      "実数型: heikin ← gokei ÷ tensuの要素数",
      "heikin を出力する",
    ),
    entry: null,
    args: "",
  },
  {
    id: "gcd",
    title: "最大公約数を求める（再帰）",
    source: lines(
      "// ユークリッドの互除法：a を b で割った余りを使って、自分自身を呼び直します",
      "○整数型: gcd(整数型: a, 整数型: b)",
      "  if (b = 0)",
      "    return a",
      "  endif",
      "  return gcd(b, a mod b)",
    ),
    entry: "gcd",
    args: "84, 36",
  },
  {
    id: "bubble",
    title: "小さい順に並べる（バブルソート）",
    source: lines(
      "// となりどうしを比べて、左のほうが大きければ入れ替えます。",
      "// 1回も入れ替えなかったら、並べ終わりです",
      "整数型の配列: narabi ← {5, 2, 9, 1, 6}",
      "整数型: i, hikae",
      "論理型: kawatta",
      "do",
      "  kawatta ← false",
      "  for (i を 1 から narabiの要素数 − 1 まで 1 ずつ増やす)",
      "    if (narabi[i] > narabi[i + 1])",
      "      hikae ← narabi[i]",
      "      narabi[i] ← narabi[i + 1]",
      "      narabi[i + 1] ← hikae",
      "      kawatta ← true",
      "    endif",
      "  endfor",
      "while (kawatta)",
      "narabi を出力する",
    ),
    entry: null,
    args: "",
  },
  {
    id: "stack",
    title: "スタック（あとに入れたものから取り出す）",
    source: lines(
      "// 配列の末尾に積み、末尾から取り出します",
      "整数型の配列: yama ← {}",
      "整数型: ue",
      "yamaの末尾 に 3 を追加する",
      "yamaの末尾 に 7 を追加する",
      "yamaの末尾 に 4 を追加する",
      "while (yamaの要素数 > 0)",
      "  ue ← yama[yamaの要素数]",
      "  ue を出力する",
      "  yamaの末尾の要素を削除する",
      "endwhile",
    ),
    entry: null,
    args: "",
  },
  {
    id: "string",
    title: "文字列の中の文字を数える",
    source: lines(
      "// bun の中に、moji が何個あるかを数えます",
      "○整数型: kazoeru(文字列型: bun, 文字型: moji)",
      "  整数型: i, kosu ← 0",
      "  for (i を 1 から bunの文字数 まで 1 ずつ増やす)",
      "    if (bun の i 文字目の文字 = moji)",
      "      kosu ← kosu + 1",
      "    endif",
      "  endfor",
      "  return kosu",
    ),
    entry: "kazoeru",
    args: '"banana", "a"',
  },
  {
    id: "infinite-loop",
    title: "誤りの例：終わらない繰返し",
    source: lines(
      "// 10 から 3 ずつ引いて、0 になるまでの回数を数えるつもりのプログラムです。",
      "// n は 10 → 7 → 4 → 1 → −2 … と進み、ちょうど 0 にはならないので、終わりません。",
      "// 条件を (n > 0) に直すと、4 が出力されます",
      "整数型: n ← 10, kaisu ← 0",
      "while (n ≠ 0)",
      "  n ← n − 3",
      "  kaisu ← kaisu + 1",
      "endwhile",
      "kaisu を出力する",
    ),
    entry: null,
    args: "",
  },
];
