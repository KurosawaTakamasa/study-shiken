# alg-0207：通れない交差点がある格子の道順の数（メモ化再帰）。
from pseudo import Array2D, report

def run(a_val, blocked_rows):
    R = len(blocked_rows); C = len(blocked_rows[0])
    blocked = Array2D(blocked_rows)
    memo = Array2D.of_size(R, C, -1)
    star = [0]
    def paths(r, c):
        if r > R or c > C:
            return a_val
        if blocked[r, c]:
            return a_val
        if r == R and c == C:
            return 1
        if memo[r, c] != -1:
            return memo[r, c]
        star[0] += 1
        memo[r, c] = paths(r + 1, c) + paths(r, c + 1)
        return memo[r, c]
    return paths(1, 1), star[0]

def brute(rows):  # 直接数える
    R = len(rows); C = len(rows[0])
    from functools import lru_cache
    @lru_cache(None)
    def f(r, c):
        if r >= R or c >= C or rows[r][c]:
            return 0
        if (r, c) == (R - 1, C - 1):
            return 1
        return f(r + 1, c) + f(r, c + 1)
    return f(0, 0)

X = True; O = False
GRID = [[O, O, X, O], [O, O, X, O], [O, O, O, O], [O, O, O, O]]
OPTIONS = {"ア": (0, 20, 11), "イ": (0, 10, 27), "ウ": (0, 10, 11), "エ": (1, 10, 11), "オ": (1, 28, 27), "カ": (0, 10, 13)}
print("brute", brute(GRID), "全部通れる4x4", run(0, [[O]*4 for _ in range(4)]))
correct, notes = [], {}
for mk, (a, b, c) in OPTIONS.items():
    try:
        val, star = run(a, GRID)
        open_ok = run(a, [[O]*4 for _ in range(4)])[0] == 20 and run(a, [[O]])[0] == 1
        ok = (val, star) == (b, c) and val == brute(GRID) and open_ok
        notes[mk] = f"a={a} 戻り値={val}（数え上げ {brute(GRID)}） ★の実行回数={star} 記述 b={b}, c={c} 全部通れる街で正しい={open_ok}"
    except Exception as e:
        ok, notes[mk] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mk)
report(correct, notes)
