# alg-0284：コムソート。空欄 a の3通りで実行し，走査回数 b と★の実行回数 c を数える。
from pseudo import Array, div, report

def comb(vals, cond):
    data = Array(vals)
    n = data.length; gap = n; swapped = True
    scans = swaps = 0
    while cond(gap, swapped):
        gap = div(gap * 10, 13)
        if gap < 1: gap = 1
        swapped = False
        scans += 1
        for i in range(1, n - gap + 1):
            if data[i] > data[i + gap]:
                data[i], data[i + gap] = data[i + gap], data[i]
                swaps += 1; swapped = True
    return data.to_list(), scans, swaps

CONDS = {
    "or": lambda g, s: g > 1 or s,
    "and": lambda g, s: g > 1 and s,
    "gap": lambda g, s: g > 1,
}
OPTIONS = {"ア": ("or", 5, 6), "イ": ("or", 6, 6), "ウ": ("and", 2, 2), "エ": ("and", 4, 6), "オ": ("gap", 4, 6)}
TESTS = [[35, 58, 41, 62, 23, 14], [1], [], [2, 1], [5, 4, 3, 2, 1, 0, 9, 8, 7, 6, 5], [3, 3, 1, 1]]
import random
random.seed(2)
for _ in range(500):
    TESTS.append([random.randint(0, 20) for _ in range(random.randint(0, 12))])
correct, notes = [], {}
for m, (k, b, c) in OPTIONS.items():
    res, scans, swaps = comb([35, 58, 41, 62, 23, 14], CONDS[k])
    fails = [t for t in TESTS if comb(t, CONDS[k])[0] != sorted(t)]
    sorted_all = not fails
    ok = sorted_all and scans == b and swaps == c
    notes[m] = f"条件={k}：結果{res} 走査{scans}回 ★{swaps}回 全テスト整列={sorted_all} 整列できない例={fails[:1]}（記載 b={b}, c={c}）"
    if ok: correct.append(m)
report(correct, notes)
