# alg-0256：負のコストがある区間の最小コスト（全ての辺の見直しの繰返し）
from pseudo import Array, report
import itertools, random

INF = 10 ** 9

def min_cost(n, fr, to, cost, ca, cb):
    fr, to, cost = Array(fr), Array(to), Array(cost)
    dist = Array([INF] * n)
    dist[1] = 0
    after1 = None
    for r in range(1, cb(n) + 1):
        for e in range(1, fr.length + 1):
            if ca(dist, fr, to, cost, e):
                dist[to[e]] = dist[fr[e]] + cost[e]
        if r == 1:
            after1 = dist[n]
    return dist[n], after1

def brute(n, edges):  # 単純な道（地点を重ねない）を全て調べる。負の閉路がないので最小値は単純な道にある
    best = INF
    def dfs(v, c, seen):
        nonlocal best
        if v == n:
            best = min(best, c)
        for f, t, w in edges:
            if f == v and t not in seen:
                dfs(t, c + w, seen | {t})
    dfs(1, 0, {1})
    return best

def has_neg_cycle(n, edges):  # 単純閉路の合計が負になるか
    for start in range(1, n + 1):
        stack = [(start, 0, {start})]
        while stack:
            v, c, seen = stack.pop()
            for f, t, w in edges:
                if f == v:
                    if t == start and c + w < 0:
                        return True
                    if t not in seen:
                        stack.append((t, c + w, seen | {t}))
    return False

CA_NOCHK = lambda d, f, t, c, e: d[f[e]] + c[e] < d[t[e]]
CA_CHK = lambda d, f, t, c, e: d[f[e]] != INF and d[f[e]] + c[e] < d[t[e]]
OPTIONS = {
    "ア": (CA_NOCHK, lambda n: n - 1, 10, 3),
    "イ": (CA_CHK, lambda n: 1, 10, 10),
    "ウ": (CA_CHK, lambda n: n - 1, 3, 3),
    "エ": (CA_CHK, lambda n: n - 1, 10, 3),
    "オ": (CA_CHK, lambda n: n - 1, 10, 7),
    "カ": (CA_CHK, lambda n: n - 2, 10, 7),
}
EX = (5, [3, 4, 2, 1, 1, 2], [5, 3, 4, 2, 3, 5], [2, -4, 3, 2, 5, 8])

random.seed(7)
CASES = []
# 境界：一直線で辺が逆順（n−1 回の見直しが必要）、到達できない地点に負の区間がある場合
CASES.append((5, [4, 3, 2, 1], [5, 4, 3, 2], [1, 1, 1, 1]))
CASES.append((3, [2], [3], [-5]))            # 地点3へは到達できない（INF を返すべき）
CASES.append((4, [1, 3], [2, 4], [1, -2]))   # 地点4へは到達できない
while len(CASES) < 300:
    n = random.randint(2, 6)
    edges = [(random.randint(1, n), random.randint(1, n), random.randint(-4, 8)) for _ in range(random.randint(1, 9))]
    edges = [x for x in edges if x[0] != x[1]]
    if not edges or has_neg_cycle(n, edges):
        continue
    CASES.append((n, [x[0] for x in edges], [x[1] for x in edges], [x[2] for x in edges]))

correct, notes = [], {}
for mark, (ca, cb, c, d) in OPTIONS.items():
    fails = []
    for (n, f, t, w) in CASES:
        got, _ = min_cost(n, f, t, w, ca, cb)
        exp = brute(n, list(zip(f, t, w)))
        if got != exp:
            fails.append((n, list(zip(f, t, w)), got, exp))
    ret, a1 = min_cost(*EX, ca, cb)
    ok = not fails and (a1, ret) == (c, d)
    notes[mark] = (f"一般のケースで正しい: {not fails}" + (f"（例：{fails[0]}）" if fails else "")
                   + f"／表1の 1回目後 dist[5]={a1}，戻り値 {ret}（全探索 {brute(5, list(zip(*EX[1:])))}）／記述 c={c}, d={d}")
    if ok:
        correct.append(mark)
report(correct, notes)
