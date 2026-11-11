"""
alg-0005（最大値の要素番号）のトレース表を作るプログラム。
関数 maxIndex の空欄に正解（a：data[i] > data[idx]、b：i）を入れて maxIndex({3, 7, 2, 7}) を動かし、
繰返しの1回ごとに、data[i]・判定する前の data[idx]・判定・更新後の idx を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def maxIndex(data):
    idx = 1
    emit(["開始", "－", "－", "－", idx])
    for i in range(2, data.length + 1):
        before = data[idx]
        if data[i] > data[idx]:  # a
            idx = i  # b
            judge = f"{data[i]} > {before}"
        else:
            judge = f"{data[i]} > {before} ではない"
        emit([i, data[i], before, judge, idx])
    return idx


assert maxIndex(Array([3, 7, 2, 7])) == 2
