# alg-0176：プリム法の空欄 a・b
from pseudo import Array, Array2D, report
import random, itertools

INF = 10**9

def min_total(w, ca, cb):
    n = w.rows
    inT = Array([False] * n)
    d = Array([INF] * n)
    total = 0
    d[1] = 0
    for k in range(1, n + 1):
        u, best = 0, INF + 1
        for v in range(1, n + 1):
            if inT[v] is False and d[v] < best:
                u, best = v, d[v]
        inT[u] = True
        total += d[u]
        for v in range(1, n + 1):
            if inT[v] is False and w[u, v] > 0 and ca(w, d, u, v):
                d[v] = cb(w, d, u, v)
    return total

def mst_truth(m):  # 総当たり（クラスカル）
    n = len(m); par = list(range(n))
    def f(x):
        while par[x] != x: x = par[x]
        return x
    es = sorted((m[i][j], i, j) for i in range(n) for j in range(i + 1, n) if m[i][j] > 0)
    t = 0
    for c, i, j in es:
        if f(i) != f(j): par[f(i)] = f(j); t += c
    return t

def connected(m):
    n = len(m); seen = {0}; st = [0]
    while st:
        x = st.pop()
        for y in range(n):
            if m[x][y] > 0 and y not in seen: seen.add(y); st.append(y)
    return len(seen) == n

EX = [[0,4,1,0,0],[4,0,2,5,0],[1,2,0,8,6],[0,5,8,0,3],[0,0,6,3,0]]
random.seed(2)
CASES = [EX, [[0]]]
while len(CASES) < 200:
    n = random.randint(2, 7)
    m = [[0]*n for _ in range(n)]
    for i in range(n):
        for j in range(i+1, n):
            if random.random() < 0.6:
                m[i][j] = m[j][i] = random.randint(1, 9)
    if connected(m): CASES.append(m)

A1 = lambda w, d, u, v: w[u, v] < d[v]
A2 = lambda w, d, u, v: d[u] + w[u, v] < d[v]
B1 = lambda w, d, u, v: w[u, v]
B2 = lambda w, d, u, v: d[u] + w[u, v]
OPTIONS = {"ア": (A1, B1), "イ": (A2, B2), "ウ": (A1, B2), "エ": (A2, B1)}
correct, notes = [], {}
for mark, (ca, cb) in OPTIONS.items():
    ex = min_total(Array2D(EX), ca, cb)
    errs = [m for m in CASES if min_total(Array2D(m), ca, cb) != mst_truth(m)]
    notes[mark] = f"表の例 → {ex}（期待11）; ランダム{len(CASES)}件中 {len(errs)}件で最小の合計と不一致"
    if not errs:
        correct.append(mark)
report(correct, notes)
