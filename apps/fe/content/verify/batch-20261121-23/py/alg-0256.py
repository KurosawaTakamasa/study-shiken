# alg-0256：負のコストを含む区間での最小コスト（全区間の見直しを繰り返す）
from pseudo import Array, report
import itertools, random

INF = 10 ** 9

def min_cost(n, frm, to, cost, a, b, snap=None):
    dist = Array([INF] * n)
    dist[1] = 0
    for r in range(1, b(n) + 1):
        for e in range(1, frm.length + 1):
            if a(dist, frm, to, cost, e):
                dist[to[e]] = dist[frm[e]] + cost[e]
        if snap is not None:
            snap.append(dist[n])
    return dist[n]

A_NOCHK = lambda d, f, t, c, e: d[f[e]] + c[e] < d[t[e]]
A_CHK = lambda d, f, t, c, e: d[f[e]] != INF and d[f[e]] + c[e] < d[t[e]]

def reference(n, edges):   # 全ての単純な道のりを調べた最小値（負の閉路なし前提）
    best = INF
    def dfs(v, seen, total):
        nonlocal best
        if v == n:
            best = min(best, total)
        for f, t, c in edges:
            if f == v and t not in seen:
                dfs(t, seen | {t}, total + c)
    dfs(1, {1}, 0)
    return best

def has_neg_cycle(n, edges):
    d = [0] * (n + 1)
    for _ in range(n):
        for f, t, c in edges:
            if d[f] + c < d[t]:
                d[t] = d[f] + c
    return any(d[f] + c < d[t] for f, t, c in edges)

T1 = [(3, 5, 2), (4, 3, -4), (2, 4, 3), (1, 2, 2), (1, 3, 5), (2, 5, 8)]
def arrs(edges):
    return (Array([e[0] for e in edges]), Array([e[1] for e in edges]), Array([e[2] for e in edges]))

random.seed(3)
CASES = [(5, T1), (3, [(2, 3, -1), (3, 2, 4)])]   # 2つ目：地点3に到達できない（INF を返すべき）
CASES.append((4, [(1, 2, 1), (2, 3, 1), (3, 4, 1)]))  # 一覧が逆順でないと n−1 回必要
CASES.append((4, [(3, 4, 1), (2, 3, 1), (1, 2, 1)]))
while len(CASES) < 300:
    n = random.randint(2, 6)
    edges = [(random.randint(1, n), random.randint(1, n), random.randint(-5, 9)) for _ in range(random.randint(1, 10))]
    edges = [e for e in edges if e[0] != e[1]]
    if edges and not has_neg_cycle(n, edges):
        CASES.append((n, edges))

OPTIONS = {
    "ア": (A_NOCHK, lambda n: n - 1, 10, 3),
    "イ": (A_CHK, lambda n: 1, 10, 10),
    "ウ": (A_CHK, lambda n: n - 2, 10, 7),
    "エ": (A_CHK, lambda n: n - 1, 3, 3),
    "オ": (A_CHK, lambda n: n - 1, 10, 3),
    "カ": (A_CHK, lambda n: n - 1, 10, 7),
}
correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    snap = []
    got = min_cost(5, *arrs(T1), a, b, snap)
    fails = [(n, e) for n, e in CASES if min_cost(n, *arrs(e), a, b) != reference(n, e)]
    ok = not fails and snap[0] == c and got == d
    notes[mark] = f"表1：1回目後 dist[5]={snap[0]}、戻り値 {got}（記述 c={c}, d={d}）、他の入力での不一致 {len(fails)} 件 {fails[:1]}"
    if ok:
        correct.append(mark)
report(correct, notes)
