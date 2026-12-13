# alg-0320：隣接行列の無向グラフのまとまり（連結成分）の個数
# 空欄 a・b に各選択肢を入れて countGroups を実行し、
#  (1) ランダムなグラフで、Union-Find で数えた連結成分の数と一致するか（繰返しが終わらないのも誤り）
#  (2) 表1 のグラフの戻り値が選択肢の c と一致するか
# を確かめる。
import random
from pseudo import Array, Array2D, report

TABLE = [
    [0, 0, 0, 1, 0, 1, 0, 0],
    [0, 0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 1, 0, 0],
    [0, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 0, 0],
]


def count_groups(rows, a, b):
    n = len(rows)
    adj = Array2D(rows)
    visited = Array([False] * n)
    stack = Array([])
    count = 0
    steps = 0
    for s in range(1, n + 1):
        if not visited[s]:
            count += 1
            visited[s] = True
            stack.append(s)
            while stack.length > 0:
                steps += 1
                if steps > 100000:
                    raise RuntimeError("繰返しが終わらない")
                v = stack[stack.length]
                stack.remove_last()
                for w in range(1, n + 1):
                    if a(adj, visited, v, w):
                        b(visited, v, w)
                        stack.append(w)
    return count


def truth(rows):
    n = len(rows)
    par = list(range(n))

    def f(x):
        while par[x] != x:
            x = par[x]
        return x
    for i in range(n):
        for j in range(n):
            if rows[i][j]:
                par[f(i)] = f(j)
    return len({f(i) for i in range(n)})


def setw(visited, v, w):
    visited[w] = True


def setv(visited, v, w):
    visited[v] = True


A1 = lambda adj, vis, v, w: adj[v, w] == 1 and not vis[w]
A2 = lambda adj, vis, v, w: adj[v, w] == 1
A3 = lambda adj, vis, v, w: not vis[w]

OPTIONS = {
    "ア": (A1, setw, 4),
    "イ": (A1, setv, 6),
    "ウ": (A2, setw, 4),
    "エ": (A3, setw, 1),
}

rnd = random.Random(0)
tests = []
for _ in range(500):
    n = rnd.randint(1, 8)
    m = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            if rnd.random() < 0.25:
                m[i][j] = m[j][i] = 1
    tests.append(m)
print("表1 の正しいまとまりの数：", truth(TABLE))

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    mism = None
    for t in tests:
        try:
            got = count_groups(t, a, b)
        except Exception as e:
            got = f"エラー({e})"
        if got != truth(t):
            mism = f"{t} で {got}（正しくは {truth(t)}）"
            break
    try:
        r = count_groups(TABLE, a, b)
    except Exception as e:
        r = f"エラー({e})"
    ok = mism is None and r == c
    notes[mark] = f"ランダムなグラフとの比較：{'すべて一致' if mism is None else '不一致 ' + mism}／表1 の戻り値 {r}，選択肢の c={c}"
    if ok:
        correct.append(mark)
report(correct, notes)
