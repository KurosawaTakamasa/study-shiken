"""
alg-0086：自己組織化探索（見つかった要素を先頭へ移動する）
  関数 access(x) は大域の配列 data から x を先頭から探し、見つかった要素を先頭に移し、
  見つかった要素番号を返す。data = {"A","B","C","D","E"} で access("C")、access("E")、access("C")
  の順に呼んだあとの data が空欄 a、3回の戻り値の合計が空欄 b。

確かめ方：
  プログラムを Array（要素番号1から）で書き直して実際に3回呼び出し、
  最後の data と戻り値の合計が、各選択肢の (a, b) と一致するかを比べる。
  あわせて、境界の入力（先頭の要素・要素数1）でも access が正しく動くことを確かめる。
"""
from pseudo import Array, report

data = None   # 大域: 文字型の配列: data


def access(x):
    global data
    i = 1                                   # 整数型: i ← 1
    while data[i] != x:                     # while (data[i] が x と等しくない)
        i = i + 1                           #   i ← i + 1
    for j in range(i, 1, -1):               # for (j を i から 2 まで 1 ずつ減らす)
        data[j] = data[j - 1]               #   data[j] ← data[j − 1]
    data[1] = x                             # data[1] ← x
    return i                                # return i


# 問題文の例
data = Array(["A", "B", "C", "D", "E"])
rets = [access("C"), access("E"), access("C")]
final, total = data.to_list(), sum(rets)
print("戻り値", rets, "合計", total, "最後の data", data)

# 境界の確認（先頭の要素を探す・要素数1）
data = Array(["A", "B", "C"])
assert access("A") == 1 and data.to_list() == ["A", "B", "C"]
data = Array(["Z"])
assert access("Z") == 1 and data.to_list() == ["Z"]
data = Array(["A", "B", "C"])
assert access("C") == 3 and data.to_list() == ["C", "A", "B"]

OPTIONS = {
    "ア": (["C", "A", "B", "E", "D"], 10),
    "イ": (["C", "E", "A", "B", "D"], 10),
    "ウ": (["C", "E", "A", "B", "D"], 11),
    "エ": (["E", "C", "A", "B", "D"], 10),
}

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    a_ok, b_ok = final == a, total == b
    notes[mark] = (f"a {'一致' if a_ok else '不一致'}（実行結果 {final}）、"
                   f"b {'一致' if b_ok else '不一致'}（実行結果 {total}、戻り値 {rets}）")
    if a_ok and b_ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
