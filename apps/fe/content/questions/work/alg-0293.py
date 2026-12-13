"""
alg-0293（周りのマスの数で次の状態が決まる二次元配列の更新）のトレース表を作るプログラム。
手続 update を1回動かし，マスごとに，更新前の値・上下左右の 1 の個数・次の値を，
トレース表の1行として出力します（行ごとに1行にまとめます）。
あわせて，誤りの選択肢の値が，それぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


G0 = [[0, 1, 0, 0], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1]]
N = 4


def make(rows):
    g = Array2D.of_size(N, N)
    for i in range(1, N + 1):
        for j in range(1, N + 1):
            g[i, j] = rows[i - 1][j - 1]
    return g


def around(g, i, j, diag=False, with_self=False):
    c = 0
    if i > 1 and g[i - 1, j] == 1:
        c = c + 1
    if i < N and g[i + 1, j] == 1:
        c = c + 1
    if j > 1 and g[i, j - 1] == 1:
        c = c + 1
    if j < N and g[i, j + 1] == 1:
        c = c + 1
    if diag:      # 斜めの4マスも数えると取り違えたとき
        for di, dj in [(-1, -1), (-1, 1), (1, -1), (1, 1)]:
            if 1 <= i + di <= N and 1 <= j + dj <= N and g[i + di, j + dj] == 1:
                c = c + 1
    if with_self and g[i, j] == 1:   # 自分のマスも数えると取り違えたとき
        c = c + 1
    return c


def next_state(s, c):
    if s == 1:
        return 1 if (c == 1 or c == 2) else 0
    return 1 if c == 2 else 0


def update(g, in_place=False, trace=False, **kw):
    """in_place=True は，別の配列を使わずに g を直接書き換えたとき（取り違え）"""
    nxt = Array2D.of_size(N, N, 0)
    for i in range(1, N + 1):
        cs = []
        for j in range(1, N + 1):
            c = around(g, i, j, **kw)
            cs.append(c)
            v = next_state(g[i, j], c)
            if in_place:
                g[i, j] = v
            nxt[i, j] = v
        if trace:
            emit([i, " ".join(str(g[i, j]) for j in range(1, N + 1)), " ".join(map(str, cs)),
                  " ".join(str(nxt[i, j]) for j in range(1, N + 1)),
                  sum(nxt[i, j] for j in range(1, N + 1))])
    for i in range(1, N + 1):
        for j in range(1, N + 1):
            g[i, j] = nxt[i, j]
    return sum(g[i, j] for i in range(1, N + 1) for j in range(1, N + 1))


CORRECT = update(make(G0), trace=True)
assert CORRECT == 9
CHOICES = {"ア": 5, "イ": 6, "ウ": 7, "エ": 8, "オ": 9, "カ": 10}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["オ"]
assert update(make(G0), diag=True) == CHOICES["ア"]
assert sum(map(sum, G0)) == CHOICES["ウ"]                 # 更新する前の個数
assert update(make(G0), in_place=True) == CHOICES["エ"]
assert update(make(G0), with_self=True) == CHOICES["カ"]
