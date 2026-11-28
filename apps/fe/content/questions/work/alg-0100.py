"""
alg-0100（グループの統合：Union-Find）のトレース表を作るプログラム。
union(1, 2)、union(3, 4)、union(2, 4)、union(5, 6) を順に呼び出し、
呼出しごとに ra・rb・行った処理・呼出し後の parent を、トレース表の1行として JSON の配列で出力します。
最後に countGroups() が 3 になること（正解イ）を確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

parent = Array([1, 2, 3, 4, 5, 6, 7])  # 大域の配列


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def find(x):
    while parent[x] != x:
        x = parent[x]
    return x


def union(a, b):
    ra = find(a)
    rb = find(b)
    if ra != rb:
        parent[ra] = rb
        action = f"parent[{ra}] ← {rb}"
    else:
        action = "何もしない"
    emit([f"union({a}, {b})", ra, rb, action, fmt(parent)])


def count_groups():
    return sum(1 for k in range(1, parent.length + 1) if parent[k] == k)


for a, b in [(1, 2), (3, 4), (2, 4), (5, 6)]:
    union(a, b)
assert parent == [2, 4, 4, 4, 6, 6, 7] and count_groups() == 3
