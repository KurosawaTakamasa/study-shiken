"""
alg-0007（挿入ソート）のトレース表を作るプログラム。
問題文に例の呼び出しがないので、解説と同じ {5, 2, 4} を使います。
手続 insertionSort の空欄に正解（a：data[j] ≦ key、b：j + 1）を入れて動かし、
「key を退避した」「data[j] を後ろにずらした」「繰返しを終えた」「key を格納した」の各時点の
i・key・j・data を、トレース表の1行として JSON の配列で出力します。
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


def insertionSort(data):
    emit(["開始", "－", "－", "－", fmt(data)])
    for i in range(2, data.length + 1):
        key = data[i]
        j = i - 1
        emit([i, key, j, f"key ← data[{i}]", fmt(data)])
        while j >= 1:
            if data[j] <= key:  # a
                emit([i, key, j, f"{data[j]} ≦ {key} なので繰返しを終了", fmt(data)])
                break
            data[j + 1] = data[j]
            emit([i, key, j - 1, f"{data[j]} > {key} なので data[{j + 1}] ← data[{j}]", fmt(data)])
            j = j - 1
        else:
            emit([i, key, j, "j ≧ 1 ではないので繰返しを終了", fmt(data)])
        data[j + 1] = key  # b
        emit([i, key, j, f"data[{j + 1}] ← key", fmt(data)])


d = Array([5, 2, 4])
insertionSort(d)
assert d == [2, 4, 5]
