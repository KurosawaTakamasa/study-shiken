"""
alg-0256（割引でコストが負になる区間がある道のりの最小コスト：全ての辺の見直しを繰り返す）のトレース表を作るプログラム。
空欄 a・b に正解を入れて minCost(5, 図の区間の一覧) を動かし，r 回目の見直し（全ての区間を1回ずつ調べる）が
終わるごとの dist[1]〜dist[5] をトレース表の1行として出力します（INF は "INF" と表示する）。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数の地図で「全ての道のりを調べた最小コスト」と一致し，
かつ c・d の値とも合うことを assert で確かめます。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

INF = 1000  # どの道のりのコストよりも十分に大きい値（擬似言語の定数 INF）


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(v):
    return "INF" if v == INF else str(v)


A_CHECK = "(dist[from[e]] ≠ INF) and (dist[from[e]] + cost[e] < dist[to[e]])"
A_NOCHECK = "dist[from[e]] + cost[e] < dist[to[e]]"
COND = {
    A_CHECK: lambda d, f, c, t: d[f] != INF and d[f] + c < d[t],
    A_NOCHECK: lambda d, f, c, t: d[f] + c < d[t],
}
TIMES = {
    "n − 1": lambda n: n - 1,
    "n − 2": lambda n: n - 2,
    "1": lambda n: 1,
}


def min_cost(n, edges, a, b, trace=False):
    """擬似言語の minCost を書き直したもの。(1回目の見直しの後の dist[n], 戻り値) を返す"""
    frm = Array([e[0] for e in edges])
    to = Array([e[1] for e in edges])
    cost = Array([e[2] for e in edges])
    dist = Array.of_length(n, INF)
    dist[1] = 0
    first = None
    for r in range(1, TIMES[b](n) + 1):
        for e in range(1, frm.length + 1):
            if COND[a](dist, frm[e], cost[e], to[e]):
                dist[to[e]] = dist[frm[e]] + cost[e]
        if r == 1:
            first = dist[n]
        if trace:
            emit([r] + [show(v) for v in dist])
    return first, dist[n]


# 図1の区間の一覧（出発，到着，コスト）。並びの順に調べる
EDGES = [(3, 5, 2), (4, 3, -4), (2, 4, 3), (1, 2, 2), (1, 3, 5), (2, 5, 8)]
assert min_cost(5, EDGES, A_CHECK, "n − 1", trace=True) == (10, 3)


def brute(n, edges):
    """地点 1 から地点 n への，同じ地点を2度通らない全ての道のりのコストの最小（確かめ用の別の方法）"""
    best = INF
    adj = {}
    for f, t, c in edges:
        adj.setdefault(f, []).append((t, c))

    def go(v, used, total):
        nonlocal best
        if v == n:
            best = min(best, total)
            return
        for t, c in adj.get(v, []):
            if t not in used:
                go(t, used | {t}, total + c)

    go(1, {1}, 0)
    return best


def has_negative_cycle(n, edges):
    """負の合計になる一巡があるかを，全ての地点の並びで調べる（問題の前提を満たす地図だけを使うため）"""
    w = {}
    for f, t, c in edges:
        w[(f, t)] = min(w.get((f, t), INF), c)
    for L in range(1, n + 1):
        for cyc in itertools.permutations(range(1, n + 1), L):
            pairs = list(zip(cyc, cyc[1:] + cyc[:1]))
            if all(p in w for p in pairs) and sum(w[p] for p in pairs) < 0:
                return True
    return False


def safe(n, edges, a, b):
    try:
        return min_cost(n, edges, a, b)
    except PseudoIndexError:
        return ("error", "error")


rng = random.Random(256)
GRAPHS = []
while len(GRAPHS) < 300:
    n = rng.randint(2, 5)
    m = rng.randint(1, 8)
    edges = []
    for _ in range(m):
        f, t = rng.sample(range(1, n + 1), 2)
        edges.append((f, t, rng.randint(-4, 9)))
    if not has_negative_cycle(n, edges):
        GRAPHS.append((n, edges))
GRAPHS.append((5, EDGES))


def always_correct(a, b):
    return all(safe(n, edges, a, b)[1] == brute(n, edges) for n, edges in GRAPHS)


CHOICES = {
    "ア": (A_NOCHECK, "n − 1", 10, 3),
    "イ": (A_CHECK, "1", 10, 10),
    "ウ": (A_CHECK, "n − 1", 3, 3),
    "エ": (A_CHECK, "n − 1", 10, 3),
    "オ": (A_CHECK, "n − 1", 10, 7),
    "カ": (A_CHECK, "n − 2", 10, 7),
}


def ok(a, b, c, d):
    return always_correct(a, b) and safe(5, EDGES, a, b) == (c, d)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# 誤りの選択肢の値が，それぞれの誤解から出る値であることを確かめる
assert safe(5, EDGES, A_NOCHECK, "n − 1") == (10, 3)  # ア：この例では同じ値になるが，a が誤り
assert safe(3, [(2, 3, -1)], A_NOCHECK, "n − 1")[1] == INF - 1  # ア：到達していない地点から更新してしまう例
assert safe(5, EDGES, A_CHECK, "1") == (10, 10)  # イ：1回で終える
assert brute(5, [e for e in EDGES if e[2] >= 0]) == 7  # オ：負の区間を使わない最小コスト
assert safe(5, EDGES, A_CHECK, "n − 2") == (10, 7)  # カ：1回足りない
