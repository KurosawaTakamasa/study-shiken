"""
alg-0001（配列の逆順）のトレース表を作るプログラム。
関数 reverse の空欄に正解（a：n ÷ 2 の商、b：n − i + 1）を入れて reverse({1, 2, 3, 4, 5}) を動かし、
繰返しの1回ごとに、交換した要素番号と交換後の data を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def reverse(data):
    n = data.length
    emit(["開始", "－", fmt(data)])
    for i in range(1, div(n, 2) + 1):  # a：n ÷ 2 の商
        tmp = data[i]
        data[i] = data[n - i + 1]  # b：n − i + 1
        data[n - i + 1] = tmp
        emit([i, f"{i} と {n - i + 1}", fmt(data)])
    return data


result = reverse(Array([1, 2, 3, 4, 5]))
assert result == [5, 4, 3, 2, 1]
