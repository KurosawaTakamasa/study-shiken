"""
alg-0134（試験日程の2日への振分け：グラフの2色の塗り分け）のトレース表を作るプログラム。
関数 split の空欄 a に正解（3 − color[u]）を入れて split(1) を動かし、
while の繰返しの1回ごとに、取り出した科目 u・新しく色を決めた科目・処理後の queue と color を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（イ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


N = 7
EDGES = [(1, 3), (1, 5), (2, 3), (5, 6), (2, 7), (6, 7), (2, 4), (4, 6)]


def make_adj(edges):
    adj = Array2D.of_size(N, N, 0)
    for a, b in edges:
        adj[a, b] = 1
        adj[b, a] = 1
    return adj


def split(adj, s, f, trace=False):
    """f(color, u) が空欄 a の式。(戻り値, color) を返す"""
    n = adj.rows
    color = Array.of_length(n, 0)
    queue = Array([])
    color[s] = 1
    queue.append(s)
    count = 0
    while queue.length > 0:
        count += 1
        u = queue[1]
        queue.remove_first()
        newly = []
        for v in range(1, n + 1):
            if adj[u, v] == 1:
                if color[v] == 0:
                    color[v] = f(color, u)
                    queue.append(v)
                    newly.append(str(v))
                elif color[v] == color[u]:
                    if trace:
                        emit([count, u, "、".join(newly) or "なし", fmt(queue), fmt(color)])
                    return False, color.to_list()
        if trace:
            emit([count, u, "、".join(newly) or "なし", fmt(queue), fmt(color)])
    return True, color.to_list()


CORRECT = lambda color, u: 3 - color[u]
PLUS1 = lambda color, u: color[u] + 1

adj = make_adj(EDGES)
assert split(adj, 1, CORRECT, trace=True) == (True, [1, 1, 2, 2, 2, 1, 2])


def valid_two(edges, color):
    """color が 1 と 2 だけで、辺の両端が別の色になっているか"""
    return all(c in (1, 2) for c in color) and all(color[a - 1] != color[b - 1] for a, b in edges)


OPTIONS = {
    "ア": ("3 − color[u]", [1, 2, 2, 1, 2, 1, 2]),
    "イ": ("3 − color[u]", [1, 1, 2, 2, 2, 1, 2]),
    "ウ": ("color[u] + 1", [1, 3, 2, 4, 2, 3, 4]),
    "エ": ("color[u] + 1", [1, 1, 2, 2, 2, 1, 2]),
}
FS = {"3 − color[u]": CORRECT, "color[u] + 1": PLUS1}
ok = []
for k, (c, b) in OPTIONS.items():
    r, color = split(adj, 1, FS[c])
    # 戻り値が true で、color が「1 と 2 だけで隣り合う科目が別の色」になり、それが b と一致するか
    if r is True and valid_two(EDGES, color) and color == b:
        ok.append(k)
assert ok == ["イ"], ok
# 誤りの a（color[u] + 1）での color（選択肢ウの b）
assert split(adj, 1, PLUS1) == (True, [1, 3, 2, 4, 2, 3, 4])
# 選択肢アの b は、辺 (2, 4) などで同じ色が隣り合うので、正しい塗り分けではない
assert not valid_two(EDGES, [1, 2, 2, 1, 2, 1, 2])
