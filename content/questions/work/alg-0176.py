"""
alg-0176（全ての地点を最も短い合計の長さでつなぐ通路の選び方：プリム法）のトレース表を作るプログラム。
空欄 a，b に正解（w[u, v] < d[v]，w[u, v]）を入れて，問題文の表の地点（5地点）について関数 minTotal を動かし，
外側の for の繰返しごとに，k・選んだ地点 u・d[u]・total・更新後の配列 d を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての辺の選び方を調べた結果（最小全域木の重みの合計）と
一致することを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


INF = 1000

A = {
    "w[u, v] < d[v]": lambda w, d, u, v: w[u, v] < d[v],
    "d[u] + w[u, v] < d[v]": lambda w, d, u, v: d[u] + w[u, v] < d[v],
}
B = {
    "w[u, v]": lambda w, d, u, v: w[u, v],
    "d[u] + w[u, v]": lambda w, d, u, v: d[u] + w[u, v],
}


def fmt(d):
    return "{" + ", ".join("∞" if x == INF else str(x) for x in d) + "}"


def min_total(rows, a, b, trace=False):
    w = Array2D(rows)
    n = w.rows
    in_t = Array.of_length(n, False)
    d = Array.of_length(n, INF)
    d[1] = 0
    total = 0
    for k in range(1, n + 1):
        u = 0
        best = INF + 1
        for v in range(1, n + 1):
            if in_t[v] is False and d[v] < best:
                u = v
                best = d[v]
        in_t[u] = True
        total = total + d[u]
        for v in range(1, n + 1):
            if in_t[v] is False and w[u, v] > 0 and A[a](w, d, u, v):
                d[v] = B[b](w, d, u, v)
        if trace:
            emit([k, u, d[u], total, fmt(d)])
    return total


EXAMPLE = [
    [0, 4, 1, 0, 0],
    [4, 0, 2, 5, 0],
    [1, 2, 0, 8, 6],
    [0, 5, 8, 0, 3],
    [0, 0, 6, 3, 0],
]
assert min_total(EXAMPLE, "w[u, v] < d[v]", "w[u, v]", trace=True) == 11


def brute(rows):
    """辺を n − 1 本選ぶ全ての組合せのうち，全ての地点がつながるものの重みの合計の最小値（確かめ用の別の方法）"""
    n = len(rows)
    edges = [(i, j, rows[i][j]) for i in range(n) for j in range(i + 1, n) if rows[i][j] > 0]
    best = None
    for comb in itertools.combinations(edges, n - 1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        merged = 0
        for i, j, _ in comb:
            ri, rj = find(i), find(j)
            if ri != rj:
                parent[ri] = rj
                merged += 1
        if merged == n - 1:
            s = sum(c for _, _, c in comb)
            best = s if best is None else min(best, s)
    return best


def random_graph(rng, n):
    while True:
        rows = [[0] * n for _ in range(n)]
        for i in range(n):
            for j in range(i + 1, n):
                if rng.random() < 0.6:
                    rows[i][j] = rows[j][i] = rng.randint(1, 9)
        if brute(rows) is not None:
            return rows


CHOICES = {
    "ア": ("w[u, v] < d[v]", "w[u, v]"),
    "イ": ("d[u] + w[u, v] < d[v]", "d[u] + w[u, v]"),
    "ウ": ("w[u, v] < d[v]", "d[u] + w[u, v]"),
    "エ": ("d[u] + w[u, v] < d[v]", "w[u, v]"),
}
rng = random.Random(176)
CASES = [EXAMPLE] + [random_graph(rng, rng.randint(2, 6)) for _ in range(200)]


def ok(a, b):
    return all(min_total(c, a, b) == brute(c) for c in CASES)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
# 誤りの選択肢で，例の地点の場合に返る値（解説の choiceNotes の根拠）
assert min_total(EXAMPLE, *CHOICES["イ"]) == 19  # 地点1からの最短距離の合計（0 + 3 + 1 + 8 + 7）
assert min_total(EXAMPLE, *CHOICES["ウ"]) == 21
assert min_total(EXAMPLE, *CHOICES["エ"]) == 14
