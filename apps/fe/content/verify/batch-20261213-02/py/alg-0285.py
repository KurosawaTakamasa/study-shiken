# alg-0285：二分探索2回で x の個数を数える。a・b の組合せで実行し，★の実行回数 c を数える。
from pseudo import Array, div, report
import itertools, random

OPS = {"<": lambda u, v: u < v, "≦": lambda u, v: u <= v}

def count_of(vals, x, a, b):
    data = Array(vals); cnt = 0
    lo = 1; hi = data.length + 1
    while lo < hi:
        mid = div(lo + hi, 2); cnt += 1
        if OPS[a](data[mid], x): lo = mid + 1
        else: hi = mid
    first = lo
    hi = data.length + 1
    while lo < hi:
        mid = div(lo + hi, 2); cnt += 1
        if OPS[b](data[mid], x): lo = mid + 1
        else: hi = mid
    return lo - first, cnt

random.seed(1)
TESTS = [([1, 2, 4, 4, 4, 4, 4, 6, 7, 8, 9, 9], 4), ([], 3), ([3], 3), ([3], 1), ([3], 5), ([2, 2, 2], 2)]
for _ in range(300):
    v = sorted(random.randint(0, 6) for _ in range(random.randint(0, 10)))
    TESTS.append((v, random.randint(-1, 7)))

OPTIONS = {"ア": ("<", "<", 8), "イ": ("<", "≦", 7), "ウ": ("<", "≦", 8), "エ": ("≦", "<", 7), "オ": ("≦", "≦", 7)}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    try:
        good = all(count_of(v, x, a, b)[0] == v.count(x) for v, x in TESTS)
        res, cnt = count_of(*TESTS[0], a, b)
        ok = good and cnt == c
        notes[m] = f"a={a}, b={b}：例の個数={res} ★{cnt}回 全テスト正しい={good}（記載 c={c}）"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok: correct.append(m)
report(correct, notes)
