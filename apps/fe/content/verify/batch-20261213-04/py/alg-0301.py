# alg-0301：二つの整列済み配列の和が target に最も近い組（二つの指標を動かす）。
import itertools
import random
from pseudo import Array, report

A_SUM_GT = lambda s, t: s > t
A_SUM_LT = lambda s, t: s < t
B_AND = lambda i, j, na: (i <= na) and (j >= 1)
B_OR = lambda i, j, na: (i <= na) or (j >= 1)


def closest(al, bl, target, cond_a, cond_b):
    a, b = Array(al), Array(bl)
    i, j = 1, b.length
    best = -1
    star = 0
    steps = 0
    while cond_b(i, j, a.length):
        steps += 1
        if steps > 1000:
            raise RuntimeError("終わらない")
        s = a[i] + b[j]  # ★
        star += 1
        diff = s - target
        if diff < 0:
            diff = -diff
        if best == -1 or diff < best:
            best = diff
        if s == target:
            return 0, star
        elif cond_a(s, target):
            i += 1
        else:
            j -= 1
    return best, star


def ref(al, bl, t):
    return min(abs(x + y - t) for x in al for y in bl)


OPTIONS = {
    "ア": (A_SUM_GT, B_AND, 9, 1),
    "イ": (A_SUM_LT, B_OR, 9, 1),
    "ウ": (A_SUM_LT, B_AND, 8, 1),
    "エ": (A_SUM_LT, B_AND, 9, 1),
    "オ": (A_SUM_LT, B_AND, 9, 3),
}
random.seed(1)
rand_cases = []
for _ in range(300):
    al = sorted(random.randint(0, 30) for _ in range(random.randint(1, 5)))
    bl = sorted(random.randint(0, 30) for _ in range(random.randint(1, 5)))
    rand_cases.append((al, bl, random.randint(0, 60)))

correct, notes = [], {}
for mark, (ca, cb, c, d) in OPTIONS.items():
    try:
        r, star = closest([4, 10, 14, 21, 24], [3, 15, 23, 25, 29], 30, ca, cb)
        bad = 0
        for al, bl, t in rand_cases:
            try:
                if closest(al, bl, t, ca, cb)[0] != ref(al, bl, t):
                    bad += 1
            except Exception:
                bad += 1
        ok = bad == 0 and star == c and r == d
        notes[mark] = f"例：戻り値 {r}，★ {star} 回（選択肢 c={c}, d={d}）。乱数300例で全探索と違う／エラー {bad} 件"
    except Exception as e:
        ok, notes[mark] = False, f"例で実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
