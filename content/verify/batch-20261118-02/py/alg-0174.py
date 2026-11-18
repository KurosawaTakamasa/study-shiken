# alg-0174：山形配列の頂上を求める二分探索
from pseudo import Array, div, report
import random

def peak(a, fa, fb, limit=1000):
    lo, hi = 1, a.length
    cnt = 0
    while lo < hi:
        cnt += 1
        if cnt > limit:
            raise RuntimeError("無限ループ")
        mid = div(lo + hi, 2)
        if a[mid] < a[mid + 1]:
            lo = fa(mid)
        else:
            hi = fb(mid)
    return lo

OPTIONS = {"ア": (lambda m: m + 1, lambda m: m), "イ": (lambda m: m, lambda m: m),
           "ウ": (lambda m: m + 1, lambda m: m - 1), "エ": (lambda m: m, lambda m: m - 1),
           "オ": (lambda m: m - 1, lambda m: m), "カ": (lambda m: m + 1, lambda m: m + 1)}
# 山形の配列を作る：左側は増加、右側は減少、頂上が最大
def gen():
    cs = [[2, 5, 8, 11, 9, 6, 4, 3, 1], [7, 4, 2], [1, 3, 6], [5], [1, 2], [2, 1]]
    random.seed(1)
    for n in range(1, 10):
        for top in range(n):
            vals = sorted(random.sample(range(1, 100), n))
            mx = vals.pop()
            left = sorted(random.sample(vals, top)) if top else []
            right = sorted(set(vals) - set(left), reverse=True)
            cs.append(left + [mx] + right)
    return cs
CASES = gen()

correct, notes = [], {}
for mark, (fa, fb) in OPTIONS.items():
    errs = []
    for c in CASES:
        exp = c.index(max(c)) + 1
        try:
            r = peak(Array(c), fa, fb)
            if r != exp:
                errs.append(f"{c}→{r}（期待{exp}）")
        except Exception as e:
            errs.append(f"{c}→{type(e).__name__}: {e}")
    notes[mark] = f"全{len(CASES)}ケース正しい" if not errs else f"{len(errs)}件誤り 例：{errs[0]}"
    if not errs:
        correct.append(mark)
report(correct, notes)
