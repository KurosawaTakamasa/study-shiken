# alg-0176：プリム法による最小全域木の長さの合計。空欄 a・b に各選択肢を入れて実行する。
import itertools, random
from pseudo import Array, Array2D, report

INF = 10 ** 9

def min_total(w, fa, fb):
    n = w.rows
    inT = Array([False] * n)
    d = Array([INF] * n)
    total = 0
    d[1] = 0
    for k in range(1, n + 1):
        u = 0
        best = INF + 1
        for v in range(1, n + 1):
            if inT[v] == False and d[v] < best:
                u = v; best = d[v]
        inT[u] = True
        total = total + d[u]
        for v in range(1, n + 1):
            if inT[v] == False and w[u, v] > 0 and fa(w, d, u, v):
                d[v] = fb(w, d, u, v)
    return total

def spec(wl):
    # 別の方法（クラスカル法：短い通路から順に，閉路にならなければ採用）で正解を求める
    n = len(wl)
    edges = sorted((wl[i][j], i, j) for i in range(n) for j in range(i + 1, n) if wl[i][j] > 0)
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x
    tot = 0
    for c, i, j in edges:
        a, b = find(i), find(j)
        if a != b:
            parent[a] = b; tot += c
    return tot

EX = [[0, 4, 1, 0, 0], [4, 0, 2, 5, 0], [1, 2, 0, 8, 6], [0, 5, 8, 0, 3], [0, 0, 6, 3, 0]]
assert spec(EX) == 11   # 問題文の例

def random_connected(n, rng):
    while True:
        wl = [[0] * n for _ in range(n)]
        for i in range(n):
            for j in range(i + 1, n):
                if rng.random() < 0.6:
                    wl[i][j] = wl[j][i] = rng.randint(1, 9)
        # 連結かを確かめる
        seen, st = {0}, [0]
        while st:
            x = st.pop()
            for y in range(n):
                if wl[x][y] > 0 and y not in seen:
                    seen.add(y); st.append(y)
        if len(seen) == n:
            return wl

rng = random.Random(1)
CASES = [EX, [[0]], [[0, 7], [7, 0]]] + [random_connected(rng.randint(2, 7), rng) for _ in range(300)]

OPTIONS = {
    "ア": (lambda w, d, u, v: w[u, v] < d[v], lambda w, d, u, v: d[u] + w[u, v]),
    "イ": (lambda w, d, u, v: w[u, v] < d[v], lambda w, d, u, v: w[u, v]),
    "ウ": (lambda w, d, u, v: d[u] + w[u, v] < d[v], lambda w, d, u, v: w[u, v]),
    "エ": (lambda w, d, u, v: d[u] + w[u, v] < d[v], lambda w, d, u, v: d[u] + w[u, v]),
}
correct, notes = [], {}
for mark, (fa, fb) in OPTIONS.items():
    ex = min_total(Array2D(EX), fa, fb)
    bad = next(((c, min_total(Array2D(c), fa, fb), spec(c)) for c in CASES
                if min_total(Array2D(c), fa, fb) != spec(c)), None)
    notes[mark] = f"表の例で {ex}（正しくは 11）／" + (f"{len(CASES)} 通りすべて正しい" if not bad
                   else f"不一致の例：w={bad[0]} で {bad[1]}（正しくは {bad[2]}）")
    if not bad:
        correct.append(mark)
for k in notes: print(k, notes[k])
report(correct, notes)
