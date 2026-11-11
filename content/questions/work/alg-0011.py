"""
alg-0011（バブルソートの交換回数）のトレース表を作るプログラム。
関数 bubbleSort を bubbleSort({4, 1, 3, 5, 2}) として動かし、内側の繰返しの1回ごとに、
i・j・比較・交換したか・処理後の data・cnt を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


after_first = None


def bubbleSort(data):
    global after_first
    cnt = 0
    emit(["開始", "－", "－", "－", fmt(data), cnt])
    for i in range(data.length, 1, -1):
        for j in range(1, i):
            a, b = data[j], data[j + 1]
            if data[j] > data[j + 1]:
                tmp = data[j]
                data[j] = data[j + 1]
                data[j + 1] = tmp
                cnt = cnt + 1
                emit([i, j, f"{a} > {b}", "する", fmt(data), cnt])
            else:
                emit([i, j, f"{a} > {b} ではない", "しない", fmt(data), cnt])
        if after_first is None:
            after_first = fmt(data)
    return cnt


cnt = bubbleSort(Array([4, 1, 3, 5, 2]))
assert after_first == "{1, 3, 4, 2, 5}" and cnt == 5  # 正解イ
