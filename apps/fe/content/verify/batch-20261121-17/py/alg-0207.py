# alg-0207：空欄 a の各値で paths を実行し、paths(1,1) の戻り値と★の行の実行回数を数える
from pseudo import Array2D, report
import itertools

def run(grid, a_val):
    R = grid.rows; C = grid.cols
    memo = Array2D.of_size(R, C, -1)
    cnt = {"star": 0}
    def paths(r, c):
        if r > R or c > C:
            return a_val
        if grid[r, c]:
            return a_val
        if r == R and c == C:
            return 1
        if memo[r, c] != -1:
            return memo[r, c]
        cnt["star"] += 1
        memo[r, c] = paths(r + 1, c) + paths(r, c + 1)
        return memo[r, c]
    return paths(1, 1), cnt["star"]

def brute(blocked):   # 道順を直接数える（DP）
    R = len(blocked); C = len(blocked[0])
    f = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R - 1, -1, -1):
        for c in range(C - 1, -1, -1):
            if blocked[r][c]: f[r][c] = 0
            elif r == R - 1 and c == C - 1: f[r][c] = 1
            else: f[r][c] = f[r + 1][c] + f[r][c + 1]
    return f[0][0]

X, O = True, False
G = [[O, O, X, O], [O, O, X, O], [O, O, O, O], [O, O, O, O]]
OPTIONS = {"ア": (0, 10, 11), "イ": (0, 10, 13), "ウ": (0, 10, 27),
           "エ": (0, 20, 11), "オ": (1, 10, 11), "カ": (1, 28, 27)}
res = {a: run(Array2D(G), a) for a in (0, 1)}
print("実行結果", res, "直接数えた道順", brute(G))
# 一般の3x3の通行パターンで a=0,1 の正しさ
gen = {}
for a in (0, 1):
    ok = True
    for bits in itertools.product([O, X], repeat=7):
        g = [[O] + list(bits[0:2]), list(bits[2:5]), list(bits[5:7]) + [O]]
        if run(Array2D(g), a)[0] != brute(g): ok = False; break
    gen[a] = ok
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    v, s = res[a]
    ok = gen[a] and (v, s) == (b, c)
    notes[mark] = f"a={a}: 戻り値 {v}、★ {s} 回（選択肢 b={b}, c={c}）、3×3全パターンで道順の数と一致={gen[a]}"
    if ok: correct.append(mark)
report(correct, notes)
