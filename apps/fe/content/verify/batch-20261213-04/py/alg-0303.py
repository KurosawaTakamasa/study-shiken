# alg-0303：木の直径（far を2回）。far・diameter を書き直して実行する。
import random
from pseudo import Array, report

dist = None  # 大域の配列


def far(adj, s):
    global dist
    queue = Array([s])
    head = 1
    best = s
    dist = Array([-1] * adj.length)
    dist[s] = 0
    while head <= queue.length:
        u = queue[head]
        head += 1
        if dist[u] > dist[best]:
            best = u
        for k in range(1, adj[u].length + 1):
            v = adj[u][k]
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                queue.append(v)
    return best


def diameter(adj, fa, fb):
    p = far(adj, 1)
    q = far(adj, fa(p))
    return fb(q), q


def make_adj(lists):
    return Array([Array(x) for x in lists])


FIG = make_adj([[2, 3], [1, 4, 5], [1, 6], [2, 7, 8], [2, 9], [3], [4, 10], [4], [5, 11], [7], [9]])

A1 = lambda p: 1
AP = lambda p: p
B1 = lambda q: dist[q]
B2 = lambda q: dist[q] + 1

OPTIONS = {
    "ア": (A1, B1, 10, 4),
    "イ": (AP, B1, 11, 6),
    "ウ": (AP, B1, 6, 6),
    "エ": (AP, B2, 6, 7),
    "オ": (AP, B2, 11, 7),
}


def ref_diam(lists):
    n = len(lists)
    best = 0
    for s in range(1, n + 1):
        d = {s: 0}
        st = [s]
        while st:
            u = st.pop()
            for v in lists[u - 1]:
                if v not in d:
                    d[v] = d[u] + 1
                    st.append(v)
        best = max(best, max(d.values()))
    return best


random.seed(3)
trees = []
for _ in range(200):
    n = random.randint(1, 10)
    lists = [[] for _ in range(n)]
    for v in range(2, n + 1):
        u = random.randint(1, v - 1)
        lists[u - 1].append(v)
        lists[v - 1].append(u)
    trees.append([sorted(x) for x in lists])

p_fig = far(FIG, 1)
print("p =", p_fig)
correct, notes = [], {}
for mark, (fa, fb, c, d) in OPTIONS.items():
    r, q = diameter(FIG, fa, fb)
    bad = sum(1 for t in trees if diameter(make_adj(t), fa, fb)[0] != ref_diam(t))
    ok = (q == c and r == d and bad == 0)
    notes[mark] = f"図1：q={q}，戻り値 {r}（選択肢 c={c}, d={d}）。乱数の木200個で直径と違う {bad} 件"
    if ok:
        correct.append(mark)
report(correct, notes)
