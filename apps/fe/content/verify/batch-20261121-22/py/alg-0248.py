# alg-0248：allot の空欄 a・b に各選択肢を入れ、例と、問題文の手順を独立に書いた結果を比べる
import random
from pseudo import Array, div, mod, report

def allot(total, ratio, a, b):
    n = ratio.length; rsum = 0
    share = Array([0] * n); rem = Array([0] * n); given = 0
    for i in range(1, n + 1):
        rsum += ratio[i]
    for i in range(1, n + 1):
        share[i] = div(total * ratio[i], rsum)
        rem[i] = a(total, ratio, i, rsum)
        given += share[i]
    for k in range(1, b(total, given, rsum) + 1):
        m = 1
        for i in range(2, n + 1):
            if rem[i] > rem[m]:
                m = i
        share[m] += 1
        rem[m] = -1
    return share.to_list()

def ref(total, ratio):   # 最大剰余方式（余りが同じなら番号の小さい順）
    rs = sum(ratio)
    sh = [total * r // rs for r in ratio]; rm = [total * r % rs for r in ratio]
    order = sorted(range(len(ratio)), key=lambda i: (-rm[i], i))
    for i in order[:total - sum(sh)]:
        sh[i] += 1
    return sh

A_OK = lambda total, ratio, i, rsum: mod(total * ratio[i], rsum)
A_NG = lambda total, ratio, i, rsum: mod(ratio[i], rsum)
B_OK = lambda total, given, rsum: total - given
B_NG = lambda total, given, rsum: mod(total, rsum)
OPTIONS = {"ア": (A_OK, B_OK, [8, 18, 37, 37]), "イ": (A_OK, B_OK, [6, 19, 38, 38]),
           "ウ": (A_NG, B_OK, [6, 18, 38, 38]), "エ": (A_OK, B_OK, [6, 19, 38, 37]),
           "オ": (A_OK, B_NG, [6, 19, 38, 37])}
random.seed(3)
TESTS = [(100, [1, 3, 6, 6]), (1, [1, 1]), (10, [1, 1, 1]), (7, [2, 5])]
TESTS += [(random.randint(1, 200), [random.randint(1, 9) for _ in range(random.randint(2, 6))]) for _ in range(300)]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        ex = allot(100, Array([1, 3, 6, 6]), a, b)
        bad = [(t, r) for t, r in TESTS if allot(t, Array(r), a, b) != ref(t, r)]
        ok = not bad and ex == c
        notes[mark] = f"例の戻り値 {ex}、c={c}、手順どおりの結果と不一致 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
