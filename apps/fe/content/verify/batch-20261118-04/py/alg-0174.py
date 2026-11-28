# alg-0174：山の形の配列の頂上を求める二分探索。空欄 a・b に各選択肢を入れ，多数の山形配列で確かめる。
from itertools import combinations
from pseudo import Array, div, report

def peak(a, fa, fb, limit=1000):
    lo, hi = 1, a.length
    count = 0
    while lo < hi:
        count += 1
        if count > limit:
            raise RuntimeError("繰返しが終わらない")
        mid = div(lo + hi, 2)
        if a[mid] < a[mid + 1]:
            lo = fa(mid)
        else:
            hi = fb(mid)
    return lo

def mountains(max_n=8):
    # 値 1..m から互いに異なる値を選び，頂上の位置を変えて山形に並べる
    res = []
    for n in range(1, max_n + 1):
        vals = list(range(1, n + 1))
        top = n
        rest = vals[:-1]
        for k in range(0, n):                        # 頂上の左に k 個
            for left in combinations(rest, k):
                right = sorted(set(rest) - set(left), reverse=True)
                res.append(sorted(left) + [top] + right)
    return res

CASES = [[2, 5, 8, 11, 9, 6, 4, 3, 1], [7, 4, 2], [1, 3, 6]] + mountains()
OPTIONS = {
    "ア": (lambda m: m, lambda m: m),
    "イ": (lambda m: m, lambda m: m - 1),
    "ウ": (lambda m: m - 1, lambda m: m),
    "エ": (lambda m: m + 1, lambda m: m - 1),
    "オ": (lambda m: m + 1, lambda m: m + 1),
    "カ": (lambda m: m + 1, lambda m: m),
}
correct, notes = [], {}
for mark, (fa, fb) in OPTIONS.items():
    bad = None
    for c in CASES:
        try:
            r = peak(Array(c), fa, fb)
            if r != c.index(max(c)) + 1:
                bad = f"{c} で {r} を返す（正しくは {c.index(max(c)) + 1}）"
        except Exception as e:
            bad = f"{c} で実行時エラー：{e}"
        if bad:
            break
    notes[mark] = f"{len(CASES)} 通りすべて正しい" if not bad else bad
    if not bad:
        correct.append(mark)
for m in notes: print(m, notes[m])
report(correct, notes)
