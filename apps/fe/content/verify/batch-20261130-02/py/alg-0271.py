# alg-0271：最短経路の数を数える幅優先探索
import random
from collections import deque
from pseudo import Array, Array2D, report

def count_routes(n, adj, s, t, a, b):
    dist = Array([-1] * n); cnt = Array([0] * n); queue = Array([s])
    dist[s] = 0; cnt[s] = 1
    while queue.length > 0:
        v = queue[1]; queue.remove_first()
        for w in range(1, n + 1):
            if adj[v, w] == 1:
                if dist[w] == -1:
                    dist[w] = dist[v] + 1
                    cnt[w] = a(cnt, v)
                    queue.append(w)
                elif b(dist, v, w):
                    cnt[w] = cnt[w] + cnt[v]
    return cnt[t]

def brute(n, edges, s, t):   # 単純な BFS で最短距離を求め，最短経路を全列挙
    g = {i: [] for i in range(1, n + 1)}
    for u, v in edges:
        g[u].append(v); g[v].append(u)
    dist = {s: 0}; dq = deque([s])
    while dq:
        u = dq.popleft()
        for v in g[u]:
            if v not in dist:
                dist[v] = dist[u] + 1; dq.append(v)
    if t not in dist: return 0
    def f(u):
        if u == t: return 1
        return sum(f(v) for v in g[u] if dist.get(v) == dist[u] + 1)
    return f(s)

def make_adj(n, edges):
    adj = Array2D.of_size(n, n, 0)
    for u, v in edges:
        adj[u, v] = 1; adj[v, u] = 1
    return adj

# 図1（alt と SVG の線の座標の両方で確認した11組）
E1 = [(1,2),(1,3),(2,3),(2,4),(3,4),(3,5),(4,6),(5,6),(5,7),(6,8),(7,8)]

A1 = lambda cnt, v: 1
A2 = lambda cnt, v: cnt[v]
A3 = lambda cnt, v: cnt[v] + 1
B1 = lambda dist, v, w: dist[w] == dist[v] + 1
B2 = lambda dist, v, w: dist[w] == dist[v]
B3 = lambda dist, v, w: dist[w] >= dist[v]
OPTIONS = {"ア": (A1, B1, 2), "イ": (A2, B1, 4), "ウ": (A2, B2, 1), "エ": (A2, B3, 7), "オ": (A3, B1, 14)}

random.seed(3)
CASES = []
for _ in range(400):
    n = random.randint(2, 8)
    edges = [(u, v) for u in range(1, n + 1) for v in range(u + 1, n + 1) if random.random() < 0.4]
    CASES.append((n, edges, 1, n))

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        r = count_routes(8, make_adj(8, E1), 1, 8, a, b)
        bad = [(n, e) for n, e, s, t in CASES if count_routes(n, make_adj(n, e), s, t, a, b) != brute(n, e, s, t)]
        ok = not bad and r == c
        notes[mark] = f"図1で countRoutes(1,8)={r}（全列挙 {brute(8, E1, 1, 8)}）, 選択肢の c={c}, ランダム{len(CASES)}件で不一致 {len(bad)}件"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
