# alg-0248：allot を書き写し，空欄 a・b に各選択肢を入れて実行する。
# 最大剰余方式（Fraction で計算）の素朴な実装と比べ，合計が total に等しいかも確かめる。
import random
from pseudo import Array, div, mod, report


def allot(total, ratio, a, b):
    n = ratio.length
    rsum = 0
    share = Array([0] * n)
    rem = Array([0] * n)
    given = 0
    for i in range(1, n + 1):
        rsum += ratio[i]
    for i in range(1, n + 1):
        share[i] = div(total * ratio[i], rsum)
        rem[i] = a(total, ratio[i], rsum)
        given += share[i]
    for k in range(1, b(total, given, rsum) + 1):
        m = 1
        for i in range(2, n + 1):
            if rem[i] > rem[m]:
                m = i
        share[m] = share[m] + 1
        rem[m] = -1
    return share.to_list()


def truth(total, ratio):
    rs = sum(ratio)
    base = [total * r // rs for r in ratio]
    rems = [total * r % rs for r in ratio]
    order = sorted(range(len(ratio)), key=lambda i: (-rems[i], i))
    for i in order[: total - sum(base)]:
        base[i] += 1
    return base


A1 = lambda t, r, rs: mod(t * r, rs)
A2 = lambda t, r, rs: mod(r, rs)
B1 = lambda t, g, rs: t - g
B2 = lambda t, g, rs: mod(t, rs)
OPTIONS = {"ア": (A1, B1, [8, 18, 37, 37]), "イ": (A1, B1, [6, 19, 38, 38]),
           "ウ": (A2, B1, [6, 18, 38, 38]), "エ": (A1, B1, [6, 19, 38, 37]),
           "オ": (A1, B2, [6, 19, 38, 37])}
random.seed(2)
TESTS = [(100, [1, 3, 6, 6]), (10, [1, 1, 1]), (1, [1, 1]), (7, [2, 5])]
TESTS += [(random.randint(1, 200), [random.randint(1, 9) for _ in range(random.randint(2, 6))]) for _ in range(300)]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        bad = [(t, r) for t, r in TESTS if allot(t, Array(r), a, b) != truth(t, r)]
        ex = allot(100, Array([1, 3, 6, 6]), a, b)
        ok = not bad and ex == c
        notes[mark] = f"例の戻り値 {ex}（合計 {sum(ex)}），c={c}，誤った入力 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
