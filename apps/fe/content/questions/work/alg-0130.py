"""
alg-0130（ダイクストラ法による最短距離）のトレース表を作るプログラム。
関数 shortest の空欄 a に正解（dist[u] + w[u, j] < dist[j]）を入れて shortest(1) を動かし、
外側の繰返しの1回ごとに、選んだ地点 u・その時点の dist[u]・道をたどった後の dist を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（ウ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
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


# 表1 の道の長さ（双方向）。道がない組は 0
W_ROWS = [
    [0, 7, 2, 6, 0, 0],
    [7, 0, 3, 0, 2, 6],
    [2, 3, 0, 0, 8, 0],
    [6, 0, 0, 0, 3, 9],
    [0, 2, 8, 3, 0, 1],
    [0, 6, 0, 9, 1, 0],
]


def shortest(w, s, cond, trace=False):
    """cond(dist, w, u, j) が空欄 a の条件"""
    n = w.rows
    dist = Array.of_length(n, 9999)
    done = Array.of_length(n, False)
    dist[s] = 0
    for i in range(1, n + 1):
        u = 0
        for j in range(1, n + 1):
            # u が 0 のときは dist[u] を評価しない（問題文の注記）
            if done[j] is False and (u == 0 or dist[j] < dist[u]):
                u = j
        done[u] = True
        for j in range(1, n + 1):
            if w[u, j] > 0 and cond(dist, w, u, j):
                dist[j] = dist[u] + w[u, j]
        if trace:
            emit([i, u, dist[u], fmt(dist)])
    return dist


w = Array2D(W_ROWS)
# 道の長さは対称（双方向）であることを確かめる
assert all(w[i, j] == w[j, i] for i in range(1, 7) for j in range(1, 7))

COND = {
    "dist[u] + w[u, j] < dist[j]": lambda d, w, u, j: d[u] + w[u, j] < d[j],
    "w[u, j] < dist[j]": lambda d, w, u, j: w[u, j] < d[j],
}

result = shortest(w, 1, COND["dist[u] + w[u, j] < dist[j]"], trace=True)
assert result == [0, 5, 2, 6, 7, 8]


def true_shortest(w, s):
    """別の方法（ベルマン・フォード法の考え方で、変化がなくなるまで更新）で最短距離を求める"""
    n = w.rows
    d = [None] + [10**9] * n
    d[s] = 0
    for _ in range(n):
        for u in range(1, n + 1):
            for v in range(1, n + 1):
                if w[u, v] > 0 and d[u] + w[u, v] < d[v]:
                    d[v] = d[u] + w[u, v]
    return d[1:]


assert true_shortest(w, 1) == [0, 5, 2, 6, 7, 8]

OPTIONS = {
    "ア": ("w[u, j] < dist[j]", [0, 16, 2, 19, 11, 10]),
    "イ": ("w[u, j] < dist[j]", [0, 5, 2, 6, 7, 8]),
    "ウ": ("dist[u] + w[u, j] < dist[j]", [0, 5, 2, 6, 7, 8]),
    "エ": ("dist[u] + w[u, j] < dist[j]", [0, 7, 2, 6, 10, 15]),
    "オ": ("dist[u] + w[u, j] < dist[j]", [0, 5, 2, 6, 7, 11]),
}
ok = []
for k, (c, b) in OPTIONS.items():
    # a の条件で、どの地点から始めても正しい最短距離になるか、かつ shortest(1) の戻り値が b か
    good_a = all(shortest(w, s, COND[c]) == true_shortest(w, s) for s in range(1, 7))
    if good_a and shortest(w, 1, COND[c]) == b:
        ok.append(k)
assert ok == ["ウ"], ok
# 誤りの a で shortest(1) が返す値（選択肢アの b）
assert shortest(w, 1, COND["w[u, j] < dist[j]"]) == [0, 16, 2, 19, 11, 10]
