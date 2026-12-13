# alg-0286：上下左右につながった区画の大きさを再帰で数える。空欄 a の2通りで実行し，b（戻り値）と c（★の回数）を求める。
import sys
from pseudo import Array2D, report
sys.setrecursionlimit(10000)

TABLE = [[1, 1, 0, 0, 1, 0],
         [0, 1, 0, 1, 1, 0],
         [0, 0, 1, 0, 1, 1],
         [1, 0, 0, 0, 0, 1],
         [1, 1, 0, 0, 0, 0]]

def run(table, a):
    grid = Array2D([row[:] for row in table]); R, C = len(table), len(table[0])
    def area(r, c):
        if r < 1 or r > R or c < 1 or c > C: return 0
        if a(grid[r, c]): return 0
        grid[r, c] = 2
        return 1 + area(r - 1, c) + area(r + 1, c) + area(r, c - 1) + area(r, c + 1)
    best = 0; star = 0
    for r in range(1, R + 1):
        for c in range(1, C + 1):
            if grid[r, c] == 1:
                s = area(r, c); star += 1
                if s > best: best = s
    return best, star

A = {"=0": lambda g: g == 0, "≠1": lambda g: g != 1}
OPTIONS = {"ア": ("=0", 6, 4), "イ": ("=0", 10, 2), "ウ": ("≠1", 5, 4), "エ": ("≠1", 6, 4), "オ": ("≠1", 10, 2)}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    try:
        best, star = run(TABLE, A[a])
        # 境界：1マスだけ・全部1の 2×2（正解は 1 と 4）
        e1 = run([[1]], A[a])[0]; e2 = run([[1, 1], [1, 1]], A[a])[0]
        ok = (best, star) == (b, c) and e1 == 1 and e2 == 4
        notes[m] = f"a={a}：戻り値{best} ★{star}回 境界[[1]]→{e1} 2×2全1→{e2}（記載 b={b}, c={c}）"
    except RecursionError:
        ok, notes[m] = False, f"a={a}：数えたマス（値2）に戻って再帰が止まらない（RecursionError）"
    if ok: correct.append(m)
report(correct, notes)
