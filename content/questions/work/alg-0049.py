"""
alg-0049（指定した値の要素を取り除いて詰める）のトレース表を作るプログラム。
removeAll を、正解（ウ：a ＝ k，b ＝ i）を入れて data ＝ {3, 1, 3, 2, 3}，x ＝ 3 で動かし、
i ごとの変数の値と data の中身を、トレース表の1行ずつ JSON の配列で出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def show(a):
    return "{" + ", ".join(str(v) for v in a) + "}"


data = Array([3, 1, 3, 2, 3])
x = 3
k = 0
for i in range(1, data.length + 1):
    v = data[i]
    if v != x:
        k = k + 1
        data[k] = data[i]  # 正解：a ＝ k，b ＝ i
        step = f"data[{k}] ← {v}"
    else:
        step = ""
    print(json.dumps([str(i), str(v), "はい" if v != x else "いいえ", str(k), step, show(data)], ensure_ascii=False))
print("戻り値", k)
