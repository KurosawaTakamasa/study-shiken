# alg-0318：隣り合う要素を両方は選ばないときの和の最大値（再帰）と呼出し回数
# 空欄 a・b に各選択肢を入れて best を実行し、
#  (1) すべての選び方を試す全探索の最大値と、多くの入力で一致するか
#  (2) 問題文の例 v={3,8,7,1,6,9} の戻り値 c と呼出し回数 d が選択肢と一致するか
# を確かめる。
import itertools
import random
import sys
from pseudo import Array, report

sys.setrecursionlimit(10000)


def run(vals, a, b):
    v = Array(vals)
    n = len(vals)
    calls = [0]

    def best(p):
        calls[0] += 1
        if calls[0] > 200000:
            raise RuntimeError("呼出しが終わらない")
        if p > n:
            return 0
        take = v[p] + best(a(p))
        skip = best(b(p))
        return take if take > skip else skip

    return best(1), calls[0]


def brute(vals):
    n = len(vals)
    m = 0
    for bits in itertools.product([0, 1], repeat=n):
        if any(bits[i] and bits[i + 1] for i in range(n - 1)):
            continue
        m = max(m, sum(x for x, s in zip(vals, bits) if s))
    return m


OPTIONS = {
    "ア": (lambda p: p + 1, lambda p: p + 1, 34, 127),
    "イ": (lambda p: p + 2, lambda p: p + 1, 18, 41),
    "ウ": (lambda p: p + 2, lambda p: p + 1, 19, 41),
    "エ": (lambda p: p + 2, lambda p: p + 1, 19, 20),
    "オ": (lambda p: p + 2, lambda p: p + 2, 16, 15),
}
EX = [3, 8, 7, 1, 6, 9]
print("全探索での例の最大値：", brute(EX))

rnd = random.Random(0)
tests = [[5], [1, 2], [2, 1], [4, 4, 4]] + [[rnd.randint(1, 20) for _ in range(rnd.randint(1, 10))] for _ in range(300)]

correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        mism = None
        for t in tests:
            got, _ = run(t, a, b)
            if got != brute(t):
                mism = f"{t} で {got}（正しくは {brute(t)}）"
                break
        val, cnt = run(EX, a, b)
        ok = mism is None and val == c and cnt == d
        notes[mark] = f"全探索との比較：{'すべて一致' if mism is None else '不一致 ' + mism}／例の戻り値 {val}，呼出し回数 {cnt}，選択肢の c={c}, d={d}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
