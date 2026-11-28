"""
alg-0002（二分探索のトレース）のトレース表を作るプログラム。
関数 search を search({3, 8, 12, 17, 25, 31, 40, 46, 52}, 31) として動かし、
繰返しの1回ごとに low・high・mid・data[mid]・count と判定の結果を、トレース表の1行として JSON の配列で出力します。
（low と high は、その回で mid を求めたときの値です）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def search(data, target):
    low = 1
    high = data.length
    count = 0
    while low <= high:
        mid = div(low + high, 2)
        count = count + 1
        row = [count, low, high, mid, data[mid]]
        if data[mid] == target:
            emit(row + [f"一致したので {count} を返す"])
            return count
        elif data[mid] < target:
            low = mid + 1
            emit(row + [f"{data[mid]} < {target} なので low ← {low}"])
        else:
            high = mid - 1
            emit(row + [f"{data[mid]} > {target} なので high ← {high}"])
    return -1


assert search(Array([3, 8, 12, 17, 25, 31, 40, 46, 52]), 31) == 3  # 正解イ：3
