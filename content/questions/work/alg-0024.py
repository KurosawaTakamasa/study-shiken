"""
alg-0024（計数ソート）のトレース表を作るプログラム。
正解ア（a：cnt[i]，b：i）を入れた countingSort を，問題文の例 data ＝ {3, 1, 3, 2} で動かす。
1つ目の繰返し（個数を数える）と2つ目の繰返し（結果を作る）の，i の1回ごとに cnt と result を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def counting_sort(data):
    cnt = Array.of_length(5, 0)
    result = Array([])
    for i in range(1, data.length + 1):
        cnt[data[i]] = cnt[data[i]] + 1
        out(["数える", i, data[i], "-", show(cnt), show(result)])
    for i in range(1, 6):
        for j in range(1, cnt[i] + 1):  # a：cnt[i] 回
            result.append(i)  # b：i
        out(["並べる", i, "-", cnt[i], show(cnt), show(result)])
    return result


assert counting_sort(Array([3, 1, 3, 2])).to_list() == [1, 2, 3, 3]
