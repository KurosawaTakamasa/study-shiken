# alg-0293：上下左右の1の個数で更新する二次元配列
from pseudo import Array2D, report

def update(g):
    def around(i, j):
        c = 0
        if i > 1 and g[i - 1, j] == 1: c += 1
        if i < 4 and g[i + 1, j] == 1: c += 1
        if j > 1 and g[i, j - 1] == 1: c += 1
        if j < 4 and g[i, j + 1] == 1: c += 1
        return c
    def nextState(s, c):
        if s == 1:
            return 1 if c in (1, 2) else 0
        return 1 if c == 2 else 0
    nxt = Array2D.of_size(4, 4, 0)
    for i in range(1, 5):
        for j in range(1, 5):
            nxt[i, j] = nextState(g[i, j], around(i, j))
    for i in range(1, 5):
        for j in range(1, 5):
            g[i, j] = nxt[i, j]

g = Array2D([[0, 1, 0, 0], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1]])
update(g)
n = sum(v for row in g.to_lists() for v in row)
correct, notes = [], {}
for m, v in zip("アイウエオカ", [5, 6, 7, 8, 9, 10]):
    notes[m] = f"{v}：実行結果 {n}、更新後 {g.to_lists()}" if v == n else f"{v}：実行結果 {n} と不一致"
    if v == n: correct.append(m)
report(correct, notes)
