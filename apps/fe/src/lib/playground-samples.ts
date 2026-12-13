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

  ■ 分野（category）と見どころ（point）（2026-11-21 に追加）
    見本が増えたので、画面の選択欄では分野ごとにまとめて（<optgroup>）並べます。
    分野は、問題プールで問題の多い分野（探索と整列・スタックとキュー・クラスとリスト・二次元配列 など）に合わせ、
    「試験でよく出る形を、まず動かして見られる」ようにしています。
    point は、実行したあとトレース表のどこを見るとよいかを1文で書いたもので、選択欄のすぐ下に出します。
    トレース表は変数が多いと、どこを見ればよいか迷うためです。

  ■ 見本を足すとき
    下の PLAYGROUND_SAMPLES に1件足し、テストに期待する結果を1つ足します。
    同じ分野の見本は、となりどうしに並べます（選択欄では、分野が最初に出てきた順にまとまりを並べるため）。
    テスト（playground-samples.test.ts）は、問題プール・配信専用の問題のプログラムと行が重なりすぎていないかも確かめます。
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
  /** 分野（選択欄の <optgroup> の見出し。例："探索と整列"） */
  category: string;
  /** 見どころ：実行したあと、トレース表のどこを見るとよいかを1文で（選択欄の下に出す） */
  point: string;
};

/** 分野ごとのまとまり（選択欄の <optgroup> 1つ分） */
export type PlaygroundSampleGroup = {
  /** 分野の名前 */
  category: string;
  /** その分野の見本（PLAYGROUND_SAMPLES の中の順のまま） */
  samples: PlaygroundSample[];
};

/**
 * 行の並びを、改行でつないで1つの文字列にする。
 * プログラムを1行ずつ書けるようにして、このファイルを読みやすくするための関数です。
 */
function lines(...rows: string[]): string {
  return rows.join("\n");
}

/**
 * 見本のプログラムの一覧（画面には、この順に並ぶ。先頭が、最初に開いたときのプログラム）。
 * 同じ分野（category）の見本は、となりどうしに並べる（groupSamplesByCategory の説明を参照）。
 */
export const PLAYGROUND_SAMPLES: PlaygroundSample[] = [
  // ---------------- 基本 ----------------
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
    category: "基本",
    point: "i が 1 ずつ増えるたびに、gokei に点数が足されていく様子を見ます。",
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
    category: "基本",
    point: "i が何文字目のときに kosu が増えるかを見ます。",
  },

  // ---------------- 探索と整列 ----------------
  {
    id: "linear-search",
    title: "前から順に探す（線形探索）",
    source: lines(
      "// 出席番号の並び bango の中から、さがす番号 nozomi を前から1つずつ比べて探します。",
      "// 見つかったら何番目かを返し、最後まで見つからなければ −1 を返します",
      "○整数型: maekara(整数型の配列: bango, 整数型: nozomi)",
      "  整数型: k",
      "  for (k を 1 から bangoの要素数 まで 1 ずつ増やす)",
      "    if (bango[k] = nozomi)",
      "      return k",
      "    endif",
      "  endfor",
      "  return −1",
    ),
    entry: "maekara",
    args: "{14, 3, 27, 8, 19}, 8",
    category: "探索と整列",
    point: "k が 1 から順に進み、bango[k] が 8 になったところで止まる様子を見ます。",
  },
  {
    id: "binary-search",
    title: "範囲を半分にして探す（二分探索）",
    source: lines(
      "// 小さい順に並んだ nedan の中から、さがす値 hoshii を探します。",
      "// 探す範囲のまん中 naka と比べて、hoshii のない側の半分を、範囲から外していきます",
      "○整数型: hanbun(整数型の配列: nedan, 整数型: hoshii)",
      "  整数型: hidari ← 1, migi ← nedanの要素数, naka",
      "  while (hidari ≦ migi)",
      "    naka ← (hidari + migi) ÷ 2 の商",
      "    if (nedan[naka] = hoshii)",
      "      return naka",
      "    elseif (nedan[naka] < hoshii)",
      "      hidari ← naka + 1",
      "    else",
      "      migi ← naka − 1",
      "    endif",
      "  endwhile",
      "  return −1",
    ),
    entry: "hanbun",
    args: "{120, 150, 180, 210, 260, 300, 340, 390}, 300",
    category: "探索と整列",
    point: "hidari と migi が近づいていき、naka が「÷ 2 の商」で決まる様子を見ます。",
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
    category: "探索と整列",
    point: "narabi の大きい数が、1回りするごとに右の端へ動いていく様子を見ます。",
  },
  {
    id: "insertion-sort",
    title: "差し込んで並べる（挿入ソート）",
    source: lines(
      "// 2番目から順に1枚ずつ取り出し、それより左（並べ終わった部分）の正しい位置に差し込みます。",
      "// 取り出した数より大きい数は、1つずつ右へずらして、差し込む場所を空けます。",
      "// j が 0 になると (j ≧ 1) が偽になり、and の右の fuda[j] は計算しません（短絡評価）",
      "整数型の配列: fuda ← {7, 3, 8, 1, 5}",
      "整数型: i, j, te",
      "for (i を 2 から fudaの要素数 まで 1 ずつ増やす)",
      "  te ← fuda[i]",
      "  j ← i − 1",
      "  while ((j ≧ 1) and (fuda[j] > te))",
      "    fuda[j + 1] ← fuda[j]",
      "    j ← j − 1",
      "  endwhile",
      "  fuda[j + 1] ← te",
      "endfor",
      "fuda を出力する",
    ),
    entry: null,
    args: "",
    category: "探索と整列",
    point: "te に取り出した数が、j を左へ動かしながら差し込まれる位置を見ます。",
  },

  // ---------------- スタックとキュー ----------------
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
    category: "スタックとキュー",
    point: "yama の右の端（末尾）だけが増えたり減ったりする様子を見ます。",
  },
  {
    id: "queue",
    title: "キュー（先に入れたものから取り出す）",
    source: lines(
      "// 受付の列のように、配列の末尾に並び、先頭から呼ばれます。",
      "// 途中で1人呼んだあとに C が並んでも、呼ばれる順は並んだ順のままです",
      "文字列型の配列: uketsuke ← {}",
      'uketsukeの末尾 に "A" を追加する',
      'uketsukeの末尾 に "B" を追加する',
      "uketsuke[1] を出力する",
      "uketsukeの先頭の要素を削除する",
      'uketsukeの末尾 に "C" を追加する',
      "while (uketsukeの要素数 > 0)",
      "  uketsuke[1] を出力する",
      "  uketsukeの先頭の要素を削除する",
      "endwhile",
    ),
    entry: null,
    args: "",
    category: "スタックとキュー",
    point: "uketsuke の末尾に足され、先頭から消えていく様子を、スタックの見本と比べて見ます。",
  },

  // ---------------- クラスとリスト ----------------
  {
    id: "class-list",
    title: "クラスで作る単方向リスト（クラス: 名前）",
    source: lines(
      "// 「クラス: 名前」の下に、字下げしてメンバ変数とコンストラクタを書きます（このアプリの決まり）。",
      "// Node は、リストの要素1つ分です。hinmoku に値を、tsugi に次の要素を入れます（次がなければ未定義）",
      "クラス: Node",
      "  文字列型: hinmoku",
      "  Node: tsugi",
      "",
      "  ○Node(文字列型: namae)",
      "    hinmoku ← namae",
      "",
      "// 3つの要素を作って、tsugi でつなぎます",
      'Node: atama ← Node("にんじん")',
      'atama.tsugi ← Node("たまねぎ")',
      'atama.tsugi.tsugi ← Node("じゃがいも")',
      "// 先頭から、tsugi をたどって順に出力します",
      "Node: ima ← atama",
      "while (ima が 未定義でない)",
      "  ima.hinmoku を出力する",
      "  ima ← ima.tsugi",
      "endwhile",
    ),
    entry: null,
    args: "",
    category: "クラスとリスト",
    point: "ima が atama から tsugi をたどって、最後に未定義になるまでを見ます。",
  },
  {
    // クラスの継承の見本（2026-12-13 に追加）。食堂のメニューは、この画面のために考えた題材です
    id: "class-inherit",
    title: "クラスの継承（クラス: 子（親 を継承））",
    source: lines(
      "// 「クラス: 子（親 を継承）」と書くと、親クラスのメンバ変数とメソッドを引き継ぎます（このアプリの決まり）。",
      "// Menu は、食堂のメニュー1品です。nedan() が、払う金額を返します",
      "クラス: Menu",
      "  文字列型: namae",
      "  整数型: teika",
      "",
      "  ○Menu(文字列型: n, 整数型: t)",
      "    namae ← n",
      "    teika ← t",
      "",
      "  ○整数型: nedan()",
      "    return teika",
      "",
      "  ○hyoji()",
      '    namae + " " + str(nedan()) + "円" を出力する',
      "",
      "// Higawari（日替わり）は Menu を継承して、nedan() だけを書き直します（上書き）",
      "クラス: Higawari（Menu を継承）",
      "  整数型: waribiki",
      "",
      "  ○Higawari(文字列型: n, 整数型: t, 整数型: w)",
      "    super(n, t)   // 親クラスのコンストラクタを呼びます",
      "    waribiki ← w",
      "",
      "  ○整数型: nedan()",
      "    return super.nedan() − waribiki   // 親クラスの nedan() の結果から、割引を引きます",
      "",
      "// 親クラス Menu の配列には、子クラス Higawari のインスタンスも入れられます",
      'Menuの配列: kondate ← {Menu("カレー", 520), Higawari("からあげ定食", 680, 100)}',
      "整数型: i",
      "for (i を 1 から kondateの要素数 まで 1 ずつ増やす)",
      "  kondate[i].hyoji()   // hyoji() の中の nedan() は、インスタンスのクラスのものが動きます",
      "endfor",
    ),
    entry: null,
    args: "",
    category: "クラスとリスト",
    point: "hyoji() は Menu に1つだけです。その中の nedan() が、カレーでは Menu の、からあげ定食では Higawari のものになるのを「どこ」の列で見ます。",
  },

  // ---------------- 二次元配列 ----------------
  {
    id: "row-sum",
    title: "二次元配列の行ごとの合計",
    source: lines(
      "// 3人の、3回の小テストの点数の表です（1行が1人分）。行ごとに合計を出力します。",
      "// 要素は 表[行, 列] と書き、行の数は「の行数」、列の数は「の列数」で分かります",
      "整数型の二次元配列: hyo ← {{6, 8, 7}, {9, 7, 10}, {5, 10, 4}}",
      "整数型: gyo, retsu, kei",
      "for (gyo を 1 から hyoの行数 まで 1 ずつ増やす)",
      "  kei ← 0",
      "  for (retsu を 1 から hyoの列数 まで 1 ずつ増やす)",
      "    kei ← kei + hyo[gyo, retsu]",
      "  endfor",
      "  kei を出力する",
      "endfor",
    ),
    entry: null,
    args: "",
    category: "二次元配列",
    point: "gyo が1つ進む間に retsu が 1 から 3 まで回り、kei が 0 に戻る様子を見ます。",
  },

  // ---------------- 再帰 ----------------
  {
    id: "gcd",
    title: "最大公約数を求める（再帰）",
    source: lines(
      "// ユークリッドの互除法：warareru（割られる数）を waru（割る数）で割った余りを使って、",
      "// 自分自身を呼び直します",
      "○整数型: gcd(整数型: warareru, 整数型: waru)",
      "  if (waru = 0)",
      "    return warareru",
      "  endif",
      "  return gcd(waru, warareru mod waru)",
    ),
    entry: "gcd",
    args: "84, 36",
    category: "再帰",
    point: "呼び直すたびに warareru と waru がどう入れ替わり、waru が 0 になるかを見ます。",
  },

  // ---------------- 誤りの例 ----------------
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
    category: "誤りの例",
    point: "n が 0 を飛び越して、負の数になっても繰り返しが続く様子を見ます。",
  },
];

/**
 * 見本を分野（category）ごとにまとめる（画面の選択欄の <optgroup> に使う）。
 * まとまりは、その分野が PLAYGROUND_SAMPLES に最初に出てきた順に並べ、
 * まとまりの中の見本も PLAYGROUND_SAMPLES の順のままにします。
 * こうしておくと、並び順を変えたいときは PLAYGROUND_SAMPLES の順を変えるだけで済みます。
 *
 * @param samples まとめる見本（省略したら PLAYGROUND_SAMPLES）
 * @returns 分野ごとのまとまりの配列
 */
export function groupSamplesByCategory(samples: PlaygroundSample[] = PLAYGROUND_SAMPLES): PlaygroundSampleGroup[] {
  const groups: PlaygroundSampleGroup[] = [];
  for (const sample of samples) {
    // すでに同じ分野のまとまりがあれば、そこに足す。なければ、新しいまとまりを末尾に作る
    const group = groups.find((g) => g.category === sample.category);
    if (group) {
      group.samples.push(sample);
    } else {
      groups.push({ category: sample.category, samples: [sample] });
    }
  }
  return groups;
}
