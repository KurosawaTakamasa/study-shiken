"""
alg-0027 のトレース表を作るプログラム（作成役の確かめ用）。
空欄に正解（a：p[i] + data[i]，b：p[r + 1] − p[l]）を入れて，
data ＝ {3, 1, 4, 1, 5} で makePrefix を動かしたときの繰返しの1回ごとの値と，
rangeSum(2, 4) の計算を，1行の JSON の配列で出力する。
"""
import json
from pseudo import Array

data = Array([3, 1, 4, 1, 5])
p = Array.of_length(data.length + 1, 0)
for i in range(1, data.length + 1):
    p[i + 1] = p[i] + data[i]  # 空欄 a の正解
    print(json.dumps([f"makePrefix：i ＝ {i}", f"p[{i}] ＋ data[{i}] ＝ {p[i]} ＋ {data[i]}", f"p[{i + 1}] ＝ {p[i + 1]}"], ensure_ascii=False))


def rangeSum(l, r):
    return p[r + 1] - p[l]  # 空欄 b の正解


v = rangeSum(2, 4)
print(json.dumps(["rangeSum(2, 4)", f"p[5] − p[2] ＝ {p[5]} − {p[2]}", f"戻り値 {v}"], ensure_ascii=False))
assert p.to_list() == [0, 3, 4, 8, 9, 14] and v == 6
