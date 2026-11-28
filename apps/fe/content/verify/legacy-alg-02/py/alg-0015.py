"""
alg-0015：ハッシュ表（線形探査法）（検証用）

■ 問題の要約
  要素数7の配列 table（空きは −1）に、15, 22, 8, 29, 6, 13 を add で格納する。
  格納位置は (x mod 7) + 1。ふさがっていたら次の位置（末尾の次は先頭）を調べる。
  test の後の table の内容を選ぶ。

■ 確かめ方
  add・test を一行ずつ書き直して実行し、table の中身と解答群の4つを比べる。
  境界として、表が1要素のとき・同じ位置に衝突が続き末尾から先頭へ回るときも試す。
"""
from pseudo import Array, mod, report

table = None   # 大域: 整数型の配列: table


def add(x):
    global table
    i = mod(x, table.length) + 1           # 整数型: i ← (x mod tableの要素数) + 1
    while table[i] != -1:                  # while (table[i] が −1 と等しくない)
        i = mod(i, table.length) + 1       #   i ← (i mod tableの要素数) + 1
    table[i] = x                           # table[i] ← x


def test():
    global table
    table = Array.of_length(7, -1)         # table ← {7個の −1}
    for x in (15, 22, 8, 29, 6, 13):       # add(15) add(22) add(8) add(29) add(6) add(13)
        add(x)
    return table.to_list()


main = test()
print("test 後の table：", main)

# 境界：要素数1の表
table = Array.of_length(1, -1)
add(5)
print("要素数1に 5 →", table.to_list())
assert table.to_list() == [5]

# 境界：末尾（7番目）で衝突し、先頭へ回る（6 mod 7 + 1 = 7、13 mod 7 + 1 = 7）
table = Array.of_length(7, -1)
add(6); add(13); add(20)
print("6,13,20 →", table.to_list())
assert table.to_list() == [13, 20, -1, -1, -1, -1, 6]

OPTIONS = {
    "ア": [13, 15, 22, 8, 29, -1, 6],
    "イ": [15, 22, 8, 29, -1, 6, 13],
    "ウ": [-1, 29, -1, -1, -1, -1, 13],
    "エ": [-1, 15, 22, 8, 29, 13, 6],
}

correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == main
    notes[mark] = f"選択肢 {seq} / 実際 {main} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
