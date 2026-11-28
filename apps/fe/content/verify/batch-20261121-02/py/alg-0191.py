# alg-0191：n=4 の盤に互いに取り合わない駒を置く方法を数える。a（斜めの判定）・b（戻ってきた後の片付け）・c（cnt）
from pseudo import Array, report

def solve(n, a, b):
    pos = Array([0] * n)
    used = Array([False] * n)
    cnt = [0]
    def safe(row, c):
        if used[c]:
            return False
        for r in range(1, row - 1 + 1):
            if a(row, r, c, pos):
                return False
        return True
    def place(row):
        if row > n:
            cnt[0] += 1
            return
        for c in range(1, n + 1):
            if safe(row, c):
                pos[row] = c
                used[c] = True
                place(row + 1)
                b(row, c, pos, used)
    place(1)
    return cnt[0]

def brute(n):
    from itertools import permutations
    return sum(1 for p in permutations(range(n)) if all(abs(p[i] - p[j]) != j - i for i in range(n) for j in range(i + 1, n)))

A_NOABS = lambda row, r, c, pos: (row - r) == (c - pos[r])
A_ABS = lambda row, r, c, pos: (row - r) == abs(c - pos[r])
def B_USED(row, c, pos, used): used[c] = False
def B_POS(row, c, pos, used): pos[row] = 0
OPTIONS = {
    "ア": (A_NOABS, B_USED, 2), "イ": (A_ABS, B_POS, 2), "ウ": (A_ABS, B_USED, 2),
    "エ": (A_ABS, B_USED, 7), "オ": (A_ABS, B_POS, 7), "カ": (A_NOABS, B_POS, 7),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = {n: solve(n, a, b) for n in (1, 4, 5, 6)}
        spec_ok = all(got[n] == brute(n) for n in got)
        ok = spec_ok and got[4] == c
        notes[mark] = f"n=4 の cnt={got[4]}，n=1,5,6 も含め全探索と一致={spec_ok}（{got}），c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
