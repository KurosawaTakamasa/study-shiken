# alg-0152 二分探索で最小の積載量：空欄 a・b と c（trucks の呼出し回数）
import random
from pseudo import Array, div, report

def trucks(w, cap, calls):
    calls[0] += 1
    cnt, load = 1, 0
    for i in range(1, w.length + 1):
        if load + w[i] > cap:
            cnt += 1; load = 0
        load += w[i]
    return cnt

def min_cap(w, k, a, b, calls):
    lo = hi = 0
    for i in range(1, w.length + 1):
        lo = max(lo, w[i]); hi += w[i]
    steps = 0
    while lo < hi:
        steps += 1
        if steps > 10000:
            raise RuntimeError("無限ループ")
        mid = div(lo + hi, 2)
        if trucks(w, mid, calls) <= k:
            lo, hi = a(lo, hi, mid)
        else:
            lo, hi = b(lo, hi, mid)
    return lo

def ref(lst, k):
    c = max(lst)
    while trucks(Array(lst), c, [0]) > k:
        c += 1
    return c

OPTIONS = {
    "ア": (lambda l, h, m: (l, m), lambda l, h, m: (m + 1, h), 3),
    "イ": (lambda l, h, m: (l, m), lambda l, h, m: (m + 1, h), 4),
    "ウ": (lambda l, h, m: (l, m - 1), lambda l, h, m: (m + 1, h), 3),
    "エ": (lambda l, h, m: (l, m - 1), lambda l, h, m: (m + 1, h), 4),
    "オ": (lambda l, h, m: (l, m), lambda l, h, m: (m, h), 4),
}
EX = [4, 8, 3, 6, 5, 2, 7]
random.seed(3)
cases = [(EX, k) for k in range(1, 9)] + [([5], 1), ([5], 3), ([3, 3, 3], 2)]
for _ in range(300):
    lst = [random.randint(1, 10) for _ in range(random.randint(1, 8))]
    cases.append((lst, random.randint(1, 9)))
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        bad = None
        for lst, k in cases:
            if min_cap(Array(lst), k, a, b, [0]) != ref(lst, k):
                bad = (lst, k); break
        calls = [0]
        v = min_cap(Array(EX), 3, a, b, calls)
        ok = bad is None and calls[0] == c
        notes[mark] = f"正しさ:{'OK' if bad is None else 'NG ' + str(bad)} 例の戻り値={v} trucks呼出し={calls[0]}（選択肢のc={c}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
