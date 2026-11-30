"""
alg-0271（幅優先探索で，最も少ない区間数で行ける経路が何通りあるかを数える）のトレース表を作るプログラム。
空欄 a・b に正解（cnt[v]，dist[w] = dist[v] + 1）を入れて countRoutes(1, 8) を動かし，
キューから機器 v を取り出して，つながっている機器を全て調べ終えるごとの v と cnt[1]〜cnt[8] を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数のネットワークで
「全ての経路を数えた，最も短い経路の数」と一致し，かつ c の値とも合うことを assert で確かめます。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D

A_ONE = "1"
A_CNT = "cnt[v]"
A_CNT1 = "cnt[v] + 1"
B_NEXT = "dist[w] = dist[v] + 1"
B_SAME = "dist[w] = dist[v]"
B_GE = "dist[w] ≧ dist[v]"

NEW = {
    A_ONE: lambda cnt, v: 1,
    A_CNT: lambda cnt, v: cnt[v],
    A_CNT1: lambda cnt, v: cnt[v] + 1,
}
ADD = {
    B_NEXT: lambda dist, v, w: dist[w] == dist[v] + 1,
    B_SAME: lambda dist, v, w: dist[w] == dist[v],
    B_GE: lambda dist, v, w: dist[w] >= dist[v],
}


def make_adj(n, edges):
    adj = Array2D.of_size(n, n, 0)
    for u, v in edges:
        adj[u, v] = 1
        adj[v, u] = 1
    return adj


def count_routes(n, adj, s, t, a, b, trace=False):
    """擬似言語の countRoutes を書き直したもの。cnt[t] を返す"""
    dist = Array.of_length(n, -1)
    cnt = Array.of_length(n, 0)
    queue = Array([s])
    dist[s] = 0
    cnt[s] = 1
    while queue.length > 0:
        v = queue[1]
        queue.remove_first()
        for w in range(1, n + 1):
            if adj[v, w] == 1:
                if dist[w] == -1:
                    dist[w] = dist[v] + 1
                    cnt[w] = NEW[a](cnt, v)
                    queue.append(w)
                elif ADD[b](dist, v, w):
                    cnt[w] = cnt[w] + cnt[v]
        if trace:
            print(json.dumps([str(v)] + [str(x) for x in cnt], ensure_ascii=False))
    return cnt[t]


N = 8
EDGES = [(1, 2), (1, 3), (2, 3), (2, 4), (3, 4), (3, 5), (4, 6), (5, 6), (5, 7), (6, 8), (7, 8)]
ADJ = make_adj(N, EDGES)
assert count_routes(N, ADJ, 1, 8, A_CNT, B_NEXT, trace=True) == 4


def brute(n, edges, s, t):
    """同じ機器を2度通らない全ての経路を作り，区間数が最も少ない経路の数を数える（確かめ用の別の方法）"""
    nbr = {v: [] for v in range(1, n + 1)}
    for u, v in edges:
        nbr[u].append(v)
        nbr[v].append(u)
    lengths = []

    def go(v, used, length):
        if v == t:
            lengths.append(length)
            return
        for w in nbr[v]:
            if w not in used:
                go(w, used | {w}, length + 1)

    go(s, {s}, 0)
    return lengths.count(min(lengths)) if lengths else 0, len(lengths)


assert brute(N, EDGES, 1, 8) == (4, 14)  # 最も短い経路は4通り，経路は全部で14通り


def always_correct(a, b):
    rnd = random.Random(20261130)
    for _ in range(300):
        n = rnd.randint(2, 7)
        pairs = [(u, v) for u in range(1, n + 1) for v in range(u + 1, n + 1)]
        edges = [p for p in pairs if rnd.random() < 0.5]
        if count_routes(n, make_adj(n, edges), 1, n, a, b) != brute(n, edges, 1, n)[0]:
            return False
    return True


CHOICES = {
    "ア": (A_ONE, B_NEXT, 2),
    "イ": (A_CNT, B_NEXT, 4),
    "ウ": (A_CNT, B_SAME, 1),
    "エ": (A_CNT, B_GE, 7),
    "オ": (A_CNT1, B_NEXT, 14),
}


def ok(a, b, c):
    return always_correct(a, b) and count_routes(N, ADJ, 1, 8, a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
# 誤りの選択肢の c が，その a・b で動かしたときの値であることを確かめる
for key, (a, b, c) in CHOICES.items():
    assert count_routes(N, ADJ, 1, 8, a, b) == c, key
