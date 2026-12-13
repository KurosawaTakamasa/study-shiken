/*
  ================================================================
  擬似言語を動かす画面（/playground）：「Python から訳す」の見本の Python
  ================================================================
  画面の「Python から訳す」のタブで選べる、短い Python のプログラムの一覧です。
  Python を習ったことのある人が、何も書かなくても「擬似言語に訳す」を押して、
  同じ処理が擬似言語ではどう書かれるのかを見比べられるようにするためのものです。

  ■ 決まり
    ・ここのプログラムは、すべてこの画面のために新しく考えたものです。
      問題プール（content/questions/）や配信専用の問題（content/sns/）のプログラムは写しません
      （理由は playground-samples.ts の先頭と同じ。だれでも見られる画面なので、解く前に中身が分かってしまうため）。
    ・訳す関数（shared/py2pseudo/ の translatePython）が訳せる書き方だけを使います
      （def・for と range・while・if / elif / else・リスト・len・append・print・class と継承 など）。
    ・どの見本も、訳せること・訳した擬似言語が実行エンジンで期待どおりに動くことを、
      単体テスト（playground-py-samples.test.ts）で確かめています。

  ■ 見本を足すとき
    下の PY_SAMPLES に1件足し、テストに期待する出力を1つ足します。
*/

/** 見本の Python 1つ分 */
export type PySample = {
  /** 見分けるための名前（英小文字とハイフン。<select> の value に使う） */
  id: string;
  /** 画面の選択肢に出す題名 */
  title: string;
  /** Python のプログラム（改行でつないだ1つの文字列） */
  source: string;
};

/**
 * 行の並びを、改行でつないで1つの文字列にする（1行ずつ書けるようにして、読みやすくするため）。
 *
 * @param rows 1行ずつの文字列
 * @returns 改行でつないだ文字列
 */
function lines(...rows: string[]): string {
  return rows.join("\n");
}

/** 見本の Python の一覧（画面には、この順に並ぶ。先頭が、最初に開いたときのプログラム） */
export const PY_SAMPLES: PySample[] = [
  {
    id: "py-steps",
    title: "合計と最大を求める（for と if）",
    source: lines(
      "# 5日間の歩数の、合計といちばん多い日の歩数を求めます",
      "hosu = [6200, 8100, 4500, 9800, 7300]",
      "gokei = 0",
      "saidai = hosu[0]",
      "for i in range(len(hosu)):",
      "    gokei = gokei + hosu[i]",
      "    if hosu[i] > saidai:",
      "        saidai = hosu[i]",
      "print(gokei)",
      "print(saidai)",
    ),
  },
  {
    id: "py-prime",
    title: "素数を出力する（関数と while）",
    source: lines(
      "# 2 から 19 までの素数を、小さい順に出力します",
      "def is_prime(n):",
      "    if n < 2:",
      "        return False",
      "    d = 2",
      "    while d * d <= n:",
      "        if n % d == 0:",
      "            return False",
      "        d = d + 1",
      "    return True",
      "",
      "for k in range(2, 20):",
      "    if is_prime(k):",
      "        print(k)",
    ),
  },
  {
    id: "py-reverse",
    title: "逆の順に並べる（リストと append）",
    source: lines(
      "# リストの要素を、逆の順に並べた新しいリストを作ります",
      "def reverse_list(a):",
      "    b = []",
      "    i = len(a) - 1",
      "    while i >= 0:",
      "        b.append(a[i])",
      "        i = i - 1",
      "    return b",
      "",
      "print(reverse_list([3, 1, 4, 1, 5]))",
    ),
  },
  {
    // クラスと継承の見本（2026-12-13 に追加）。擬似言語では「クラス: 名前（親 を継承）」に訳される。
    // 見どころ：self.namae が namae になること、同じ名前の引数が namae0 になること、
    // 親クラスの型の配列（Kenの配列）に子クラスのインスタンスが入り、ryokin() は入っているインスタンスのクラスのものが動くこと（多態）
    id: "py-class",
    title: "入場券の料金を求める（クラスと継承）",
    source: lines(
      "# 入場券（Ken）と、料金が半額になる学生券（GakuseiKen）を作って、合計の料金を求めます",
      "class Ken:",
      "    def __init__(self, namae, nedan):",
      "        self.namae = namae",
      "        self.nedan = nedan",
      "",
      "    def ryokin(self):",
      "        return self.nedan",
      "",
      "    def hyoji(self):",
      '        print(f"{self.namae}: {self.ryokin()}円")',
      "",
      "",
      "class GakuseiKen(Ken):",
      "    def __init__(self, nedan):",
      '        super().__init__("学生", nedan)',
      "",
      "    def ryokin(self):",
      "        return self.nedan // 2",
      "",
      "",
      'ichiran = [Ken("大人", 1200), GakuseiKen(1200), Ken("子ども", 500)]',
      "gokei = 0",
      "for ken in ichiran:",
      "    ken.hyoji()",
      "    gokei = gokei + ken.ryokin()",
      "print(gokei)",
    ),
  },
];
