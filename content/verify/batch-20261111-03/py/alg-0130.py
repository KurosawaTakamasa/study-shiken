# alg-0130：ダイクストラ法 shortest(1)
from pseudo import Array, Array2D, report

W = [[0,7,2,6,0,0],[7,0,3,0,2,6],[2,3,0,0,8,0],[6,0,0,0,3,9],[0,2,8,3,0,1],[0,6,0,9,1,0]]

def shortest(w, s, cond):
    n = w.rows
    dist = Array([9999] * n)
    done = Array([False] * n)
    dist[s] = 0
    for i in range(1, n + 1):
        u = 0
        for j in range(1, n + 1):
            if done[j] == False and (u == 0 or dist[j] < dist[u]):  # u==0 のとき dist[u] は評価しない（短絡）
                u = j
        done[u] = True
        for j in range(1, n + 1):
            if w[u, j] > 0 and cond(w, dist, u, j):
                dist[j] = dist[u] + w[u, j]
    return dist.to_list()

def ref(Wl, s):  # 別の方法（ベルマン・フォード的な繰返し）で最短距離
    n = len(Wl); d = [10**9]*n; d[s-1] = 0
    for _ in range(n):
        for u in range(n):
            for v in range(n):
                if Wl[u][v] > 0 and d[u] + Wl[u][v] < d[v]:
                    d[v] = d[u] + Wl[u][v]
    return d

A = {
    "w[u, j] < dist[j]": lambda w, dist, u, j: w[u, j] < dist[j],
    "dist[u] + w[u, j] < dist[j]": lambda w, dist, u, j: dist[u] + w[u, j] < dist[j],
}
OPTIONS = {
    "ア": ("w[u, j] < dist[j]", [0,16,2,19,11,10]),
    "イ": ("w[u, j] < dist[j]", [0,5,2,6,7,8]),
    "ウ": ("dist[u] + w[u, j] < dist[j]", [0,5,2,6,7,8]),
    "エ": ("dist[u] + w[u, j] < dist[j]", [0,7,2,6,10,15]),
    "オ": ("dist[u] + w[u, j] < dist[j]", [0,5,2,6,7,11]),
}
print("参照解 s=1:", ref(W, 1))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = shortest(Array2D(W), 1, A[a])
        others = all(shortest(Array2D(W), s, A[a]) == ref(W, s) for s in range(1, 7))
        ok = got == b and got == ref(W, 1) and others
        notes[mark] = f"a={a}: shortest(1)={got}, 全出発点で参照解と一致={others}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
