"""
alg-0086（自己組織化探索）のトレース表を作るプログラム。
data ＝ {"A", "B", "C", "D", "E"} から access("C")，access("E")，access("C") の順に呼び出し，
呼出しごとに見つかった位置 i（＝戻り値）と，処理後の data を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


data = Array(["A", "B", "C", "D", "E"])  # 大域の配列


def access(x):
    i = 1
    while data[i] != x:
        i = i + 1
    # 先頭から i − 1 番目までを1つずつ後ろへずらし，x を先頭に置く
    for j in range(i, 1, -1):
        data[j] = data[j - 1]
    data[1] = x
    return i


def show(arr):
    """配列を {C, A, B, D, E} の形にする（解説の表と同じ書き方）"""
    return "{" + ", ".join(arr) + "}"


total = 0
for x in ["C", "E", "C"]:
    i = access(x)
    total += i
    out([f'access("{x}")', i, show(data)])
out(["合計", total, ""])
assert show(data) == "{C, E, A, B, D}" and total == 10
