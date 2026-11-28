"""
alg-0031 のトレース表を作るプログラム（作成役の確かめ用）。
関数 sumEvenAtOdd の空欄に正解「(i mod 2 が 1 と等しい) and (data[i] mod 2 が 0 と等しい)」を入れて，
sumEvenAtOdd({4, 7, 6, 2, 3, 8}) を動かし，繰返しの1回ごとの値を1行の JSON の配列で出力する。
"""
import json
from pseudo import Array, mod

data = Array([4, 7, 6, 2, 3, 8])
s = 0
for i in range(1, data.length + 1):
    cond = mod(i, 2) == 1 and mod(data[i], 2) == 0  # 空欄の正解
    if cond:
        s = s + data[i]
    print(json.dumps([str(i), str(data[i]), str(mod(i, 2)), str(mod(data[i], 2)),
                      "真" if cond else "偽", str(s)], ensure_ascii=False))
assert s == 10
