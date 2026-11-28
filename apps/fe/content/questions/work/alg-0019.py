"""
alg-0019（選択ソートのトレース）のトレース表を作るプログラム。
selectionSort({5, 3, 8, 1, 4}) を動かし，外側の繰返しの1回ごとに i，m，i と m が異なるか，cnt，処理後の data を出力する。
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


def selection_sort(data):
    n = data.length
    cnt = 0
    for i in range(1, n):
        m = i
        for j in range(i + 1, n + 1):
            if data[j] < data[m]:
                m = j
        diff = i != m
        if diff:
            cnt += 1
        data[i], data[m] = data[m], data[i]
        out([i, m, "はい" if diff else "いいえ", cnt, show(data)])
    return cnt


assert selection_sort(Array([5, 3, 8, 1, 4])) == 2
