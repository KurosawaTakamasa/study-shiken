# alg-0165 の検証：空欄 a・b の各組合せで makeSum と rectSum を実行し，
# 問題文の例（19）と，乱数の配列のすべての長方形について直接足し合わせた値と比べる。
import random
from pseudo import Array2D, report

def make_sum(g, a_expr):
    m, n = g.rows, g.cols
    s = Array2D.of_size(m + 1, n + 1, fill=0)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            s[i + 1, j + 1] = g[i, j] + a_expr(s, i, j)
    return s

def rect_sum(s, r1, c1, r2, c2, b_expr):
    return s[r2 + 1, c2 + 1] - s[r1, c2 + 1] - s[r2 + 1, c1] + b_expr(s, r1, c1)

def direct(g, r1, c1, r2, c2):
    return sum(g[i, j] for i in range(r1, r2 + 1) for j in range(c1, c2 + 1))

A = {
    "上+左": lambda s, i, j: s[i, j + 1] + s[i + 1, j],
    "上+左+左上": lambda s, i, j: s[i, j + 1] + s[i + 1, j] + s[i, j],
    "上+左−左上": lambda s, i, j: s[i, j + 1] + s[i + 1, j] - s[i, j],
}
B = {"s[r1,c1]": lambda s, r1, c1: s[r1, c1], "s[r1+1,c1+1]": lambda s, r1, c1: s[r1 + 1, c1 + 1]}
OPTIONS = {
    "ア": ("上+左", "s[r1,c1]"), "イ": ("上+左", "s[r1+1,c1+1]"),
    "ウ": ("上+左+左上", "s[r1,c1]"), "エ": ("上+左+左上", "s[r1+1,c1+1]"),
    "オ": ("上+左−左上", "s[r1,c1]"), "カ": ("上+左−左上", "s[r1+1,c1+1]"),
}
EX = Array2D([[3, 1, 4, 1], [5, 9, 2, 6], [5, 3, 5, 8]])
random.seed(2)
grids = [EX, Array2D([[7]])] + [
    Array2D([[random.randint(-5, 9) for _ in range(c)] for _ in range(r)])
    for r, c in [(random.randint(1, 4), random.randint(1, 4)) for _ in range(100)]
]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ex = rect_sum(make_sum(EX, A[a]), 2, 2, 3, 3, B[b])
    fail = None
    for g in grids:
        s = make_sum(g, A[a])
        for r1 in range(1, g.rows + 1):
            for r2 in range(r1, g.rows + 1):
                for c1 in range(1, g.cols + 1):
                    for c2 in range(c1, g.cols + 1):
                        got = rect_sum(s, r1, c1, r2, c2, B[b])
                        if got != direct(g, r1, c1, r2, c2) and fail is None:
                            fail = f"g={g} の ({r1},{c1})-({r2},{c2}) で {got}（正しくは {direct(g, r1, c1, r2, c2)}）"
    notes[mark] = f"例 → {ex}／" + ("全ての長方形で直接の合計と一致" if fail is None else "不一致の例：" + fail)
    if ex == 19 and fail is None:
        correct.append(mark)
report(correct, notes)
