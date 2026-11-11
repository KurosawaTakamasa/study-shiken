"""
alg-0056（連続する部分の和の最大値）のトレース表を作るプログラム。
maxSub を、正解（イ：a ＝ cur + data[i]）を入れて data ＝ {2, −5, 3, −1, 4, −2} で動かし、
i ごとの data[i]・cur + data[i]（更新前の cur で計算）・新しい cur・best を、
トレース表の1行ずつ JSON の配列で出力する（i ＝ 1 の行は、for の前の初期値）。負の数は「−」で書く。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def s(v):
    return str(v).replace("-", "−")


data = Array([2, -5, 3, -1, 4, -2])
best = data[1]
cur = data[1]
print(json.dumps(["1", s(data[1]), "－", s(cur), s(best)], ensure_ascii=False))
for i in range(2, data.length + 1):
    ext = cur + data[i]
    cur = max(data[i], ext)  # 正解：a ＝ cur + data[i]
    best = max(best, cur)
    print(json.dumps([str(i), s(data[i]), s(ext), s(cur), s(best)], ensure_ascii=False))
print("戻り値", best)
