# alg-0165：二次元の累積和。空欄 a（makeSum）と b（rectSum）に各選択肢を入れ、
# 全ての長方形の範囲について、直接足した合計と比べる。
import random
from pseudo import Array2D, report

def make_sum(gl, a):
    g = Array2D(gl)
    m, n = g.rows, g.cols
    s = Array2D.of_size(m + 1, n + 1, fill=0)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            s[i + 1, j + 1] = g[i, j] + a(s, i, j)
    return s

def rect_sum(s, r1, c1, r2, c2, b):
    return s[r2 + 1, c2 + 1] - s[r1, c2 + 1] - s[r2 + 1, c1] + b(s, r1, c1)

A = {
    "上+左−左上": lambda s, i, j: s[i, j + 1] + s[i + 1, j] - s[i, j],
    "上+左+左上": lambda s, i, j: s[i, j + 1] + s[i + 1, j] + s[i, j],
    "上+左": lambda s, i, j: s[i, j + 1] + s[i + 1, j],
}
B = {
    "s[r1,c1]": lambda s, r1, c1: s[r1, c1],
    "s[r1+1,c1+1]": lambda s, r1, c1: s[r1 + 1, c1 + 1],
}
OPTIONS = {
    "ア": ("上+左−左上", "s[r1,c1]"), "イ": ("上+左−左上", "s[r1+1,c1+1]"),
    "ウ": ("上+左+左上", "s[r1,c1]"), "エ": ("上+左", "s[r1,c1]"),
    "オ": ("上+左+左上", "s[r1+1,c1+1]"), "カ": ("上+左", "s[r1+1,c1+1]"),
}

def direct(g, r1, c1, r2, c2):
    return sum(g[i - 1][j - 1] for i in range(r1, r2 + 1) for j in range(c1, c2 + 1))

EX = [[3, 1, 4, 1], [5, 9, 2, 6], [5, 3, 5, 8]]
GRIDS = [EX, [[7]], [[1, 2, 3]], [[1], [2], [3]], [[2, 2], [2, 2]]]
random.seed(2)
GRIDS += [[[random.randint(-5, 9) for _ in range(random.randint(1, 4))] for _ in range(1)] for _ in range(0)]
for _ in range(50):
    m, n = random.randint(1, 4), random.randint(1, 4)
    GRIDS.append([[random.randint(-5, 9) for _ in range(n)] for _ in range(m)])

correct, notes = [], {}
for mark, (ak, bk) in OPTIONS.items():
    try:
        bad = None
        for g in GRIDS:
            s = make_sum(g, A[ak])
            m, n = len(g), len(g[0])
            for r1 in range(1, m + 1):
                for r2 in range(r1, m + 1):
                    for c1 in range(1, n + 1):
                        for c2 in range(c1, n + 1):
                            got, exp = rect_sum(s, r1, c1, r2, c2, B[bk]), direct(g, r1, c1, r2, c2)
                            if got != exp and bad is None:
                                bad = (g, (r1, c1, r2, c2), got, exp)
        ex = rect_sum(make_sum(EX, A[ak]), 2, 2, 3, 3, B[bk])
        ok = bad is None
        notes[mark] = f"a={ak}, b={bk}：例 rectSum(…,2,2,3,3)={ex}。" + ("全ての範囲で直接の合計と一致" if ok else f"g={bad[0]} 範囲{bad[1]} で {bad[2]}（正しくは {bad[3]}）")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
