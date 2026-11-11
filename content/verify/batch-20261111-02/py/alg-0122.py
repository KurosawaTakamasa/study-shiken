# alg-0122 minMaxSort の空欄 a に各条件を入れて実行し、整列できるか・lo=2 の回の直後の data が b と一致するかを確かめる。
import itertools, random
from pseudo import Array, report

def run(vals, cond):
    data = Array(vals)
    def swap(x, y):
        data[x], data[y] = data[y], data[x]
    lo, hi = 1, data.length
    snap = None
    while lo < hi:
        mn = mx = lo
        for i in range(lo + 1, hi + 1):
            if data[i] < data[mn]: mn = i
            if data[i] > data[mx]: mx = i
        swap(lo, mn)
        if cond(lo, hi, mn, mx):
            mx = mn
        swap(hi, mx)
        if lo == 2:
            snap = data.to_list()
        lo += 1; hi -= 1
    return data.to_list(), snap

CONDS = {
    "mx==lo": lambda lo, hi, mn, mx: mx == lo,
    "mn==hi": lambda lo, hi, mn, mx: mn == hi,
    "mx==hi": lambda lo, hi, mn, mx: mx == hi,
    "mn==mx": lambda lo, hi, mn, mx: mn == mx,
}
EX = [9, 4, 7, 1, 6, 3, 8]

def sorts_all(cond):
    # 全て異なる値の、要素数1〜6の全順列で整列できるか（境界：要素数1・2、最大が先頭など）
    for n in range(1, 7):
        for p in itertools.permutations(range(1, n + 1)):
            res, _ = run(list(p), cond)
            if res != sorted(p):
                return False, list(p), res
    return True, None, None

OPTIONS = {
    "ア": ("mx==lo", [1, 3, 7, 4, 6, 8, 9]),
    "イ": ("mn==hi", [8, 3, 7, 9, 6, 4, 1]),
    "ウ": ("mx==hi", [8, 3, 7, 4, 6, 9, 1]),
    "エ": ("mx==lo", [1, 3, 4, 6, 7, 8, 9]),
    "オ": ("mn==mx", [1, 3, 7, 4, 6, 8, 9]),
}
correct, notes = [], {}
for m, (c, b) in OPTIONS.items():
    final, snap = run(EX, CONDS[c])
    ok_all, bad, badres = sorts_all(CONDS[c])
    ok = ok_all and final == sorted(EX) and snap == b
    notes[m] = f"a={c}: 例の最終={final}, lo=2後={snap}, b一致={snap == b}, 全順列で整列={ok_all}" + ("" if ok_all else f"（反例 {bad}→{badres}）")
    if ok:
        correct.append(m)
report(correct, notes)
