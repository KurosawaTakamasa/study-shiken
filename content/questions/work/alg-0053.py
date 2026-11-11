"""
alg-0053（深さ優先探索の訪問順）のトレース表を作るプログラム。
dfs(1) を呼び出し、for で隣の頂点 graph[v][k] を調べるたびに、
v・k・調べた頂点・訪問済みか・処理・ここまでの出力を、トレース表の1行ずつ JSON の配列で出力する。
（正解はエ：1, 2, 4, 3, 5, 6）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

graph = Array([Array([2, 3]), Array([1, 4]), Array([1, 4, 5]), Array([2, 3, 6]), Array([3, 6]), Array([4, 5])])
visited = Array.of_length(6, False)
out = []


def dfs(v):
    visited[v] = True
    out.append(str(v))
    for k in range(1, graph[v].length + 1):
        w = graph[v][k]
        if visited[w] is False:
            print(json.dumps([str(v), str(k), str(w), "いいえ", f"dfs({w}) を呼ぶ", ", ".join(out)], ensure_ascii=False))
            dfs(w)
        else:
            print(json.dumps([str(v), str(k), str(w), "はい", "何もしない", ", ".join(out)], ensure_ascii=False))


dfs(1)
print("出力", ", ".join(out))
