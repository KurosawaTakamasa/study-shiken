# alg-0134：試験日程の2日への振分け（2彩色） split(1)
from pseudo import Array, Array2D, report

PAIRS = [(1, 3), (1, 5), (2, 3), (5, 6), (2, 7), (6, 7), (2, 4), (4, 6)]  # 表1
n = 7

def build():
    adj = Array2D.of_size(n, n, 0)
    for i, j in PAIRS:
        adj[i, j] = 1; adj[j, i] = 1
    return adj

def split(adj, s, a):
    g = {}
    nn = adj.rows
    queue = Array([])
    color = Array([0] * nn)
    color[s] = 1
    queue.append(s)
    while queue.length > 0:
        u = queue[1]
        queue.remove_first()
        for v in range(1, nn + 1):
            if adj[u, v] == 1:
                if color[v] == 0:
                    color[v] = a(color, u)
                    queue.append(v)
                elif color[v] == color[u]:
                    return False, color.to_list()
    return True, color.to_list()

def valid(col):
    return all(c in (1, 2) for c in col) and all(col[i-1] != col[j-1] for i, j in PAIRS)

A = {"3 − color[u]": lambda color, u: 3 - color[u], "color[u] + 1": lambda color, u: color[u] + 1}
OPTIONS = {
    "ア": ("3 − color[u]", [1, 2, 2, 1, 2, 1, 2]),
    "イ": ("3 − color[u]", [1, 1, 2, 2, 2, 1, 2]),
    "ウ": ("color[u] + 1", [1, 3, 2, 4, 2, 3, 4]),
    "エ": ("color[u] + 1", [1, 1, 2, 2, 2, 1, 2]),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        ret, col = split(build(), 1, A[a])
        ok = ret is True and col == b and valid(col)
        notes[mark] = f"a={a}: 戻り値 {ret}, color={col}, 条件を満たす振分け={valid(col)}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
