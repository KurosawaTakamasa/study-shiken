# alg-0253：後ろに空きのある配列への，後ろからの併合
from pseudo import Array, report
import random

def merge_into(a_list, m, b_list, n, ca, cb):
    a, b = Array(a_list), Array(b_list)
    i, j, k = m, n, m + n
    snap = None
    while i >= 1 and j >= 1:
        if ca(a, b, i, j):
            a[k] = a[i]; i -= 1
        else:
            a[k] = b[j]; j -= 1
        k -= 1
    snap = a.to_list()          # 最初の while を抜けた時点
    guard = 0
    while cb(i, j):
        a[k] = b[j]; j -= 1; k -= 1
        guard += 1
        if guard > 100:
            raise RuntimeError("無限ループ")
    return a.to_list(), snap

CA_GT = lambda a, b, i, j: a[i] > b[j]
CA_LT = lambda a, b, i, j: a[i] < b[j]
CB_J = lambda i, j: j >= 1
CB_I = lambda i, j: i >= 1
OPTIONS = {
    "ア": (CA_GT, CB_J, [4, 4, 5, 6, 7, 9]),
    "イ": (CA_GT, CB_I, [4, 4, 5, 6, 7, 9]),
    "ウ": (CA_GT, CB_J, [1, 4, 5, 6, 7, 9]),
    "エ": (CA_GT, CB_J, [1, 1, 1, 1, 0, 0]),
    "オ": (CA_LT, CB_J, [4, 6, 9, 1, 5, 7]),
    "カ": (CA_LT, CB_I, [4, 6, 9, 1, 5, 7]),
}
random.seed(1)
CASES = [([4, 6, 9], [1, 5, 7]), ([1, 2], [3, 4]), ([3, 4], [1, 2]), ([5], [5]), ([2, 2, 3], [1, 2]), ([7], [1, 2, 3])]
for _ in range(50):
    m, n = random.randint(1, 5), random.randint(1, 5)
    CASES.append((sorted(random.randint(0, 9) for _ in range(m)), sorted(random.randint(0, 9) for _ in range(n))))

correct, notes = [], {}
for mark, (ca, cb, c) in OPTIONS.items():
    try:
        allok = True
        for x, y in CASES:
            res, _ = merge_into(x + [0] * len(y), len(x), y, len(y), ca, cb)
            if res != sorted(x + y):
                allok = False; bad = (x, y, res); break
        _, snap = merge_into([4, 6, 9, 0, 0, 0], 3, [1, 5, 7], 3, ca, cb)
        ok = allok and snap == c
        notes[mark] = f"全ケースで整列: {allok}{'' if allok else f'（例 {bad}）'}／例の最初の while 後 {snap}／c の記述 {c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
