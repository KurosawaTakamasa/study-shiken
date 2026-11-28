# alg-0175：分割数 count(n, m)
from pseudo import report
import sys
sys.setrecursionlimit(5000)

def make(fa, fb):
    depth = [0]
    def count(n, m):
        depth[0] += 1
        if depth[0] > 200000:
            raise RecursionError("呼出しが多すぎる（終わらない）")
        if n == 0: return 1
        if m == 0: return 0
        if m > n: return count(n, n)
        return count(*fa(n, m)) + count(*fb(n, m))
    return count

def truth(n, m):  # 総当たり
    def rec(n, mx):
        if n == 0: return 1
        return sum(rec(n - x, x) for x in range(1, min(n, mx) + 1))
    return rec(n, m)

OPTIONS = {"ア": (lambda n, m: (n - m, m), lambda n, m: (n, m - 1)),
           "イ": (lambda n, m: (n - m, m - 1), lambda n, m: (n, m - 1)),
           "ウ": (lambda n, m: (n - m, m), lambda n, m: (n - 1, m - 1)),
           "エ": (lambda n, m: (n - 1, m), lambda n, m: (n, m - 1)),
           "オ": (lambda n, m: (n - m, m - 1), lambda n, m: (n - 1, m - 1))}
CASES = [(n, m) for n in range(0, 9) for m in range(0, 9)]
correct, notes = [], {}
for mark, (fa, fb) in OPTIONS.items():
    errs = []
    for n, m in CASES:
        try:
            r = make(fa, fb)(n, m)
            if r != truth(n, m):
                errs.append(f"count({n},{m})={r}（期待{truth(n, m)}）")
        except RecursionError as e:
            errs.append(f"count({n},{m})：終わらない")
    ex = make(fa, fb)
    try: ex44, ex42 = ex(4, 4), ex(4, 2)
    except RecursionError: ex44 = ex42 = "終わらない"
    notes[mark] = f"count(4,4)={ex44}, count(4,2)={ex42}; " + ("全ケース一致" if not errs else f"{len(errs)}件誤り 例：{errs[0]}")
    if not errs:
        correct.append(mark)
report(correct, notes)
