# alg-0240：ハフマン符号の木のビット数
import heapq
from pseudo import Array, report

def total_bits(w, cond):
    n = w.length; total = 0
    for r in range(1, n):
        p = q = 0
        for k in range(1, n + 1):
            if w[k] != -1:
                if p == 0 or w[k] < w[p]:      # 左が成り立てば右は評価しない
                    q = p; p = k
                elif cond(w, k, q):
                    q = k
        s = w[p] + w[q]
        total += s
        w[p] = s; w[q] = -1
    return total

def model(lst):
    h = list(lst); heapq.heapify(h); t = 0
    while len(h) > 1:
        a = heapq.heappop(h); b = heapq.heappop(h); t += a + b; heapq.heappush(h, a + b)
    return t

A = lambda w, k, q: q == 0 or w[k] < w[q]      # q が 0 なら右は評価しない
C = lambda w, k, q: w[k] < w[q]
DATA = [3, 8, 12, 5, 2, 10]
EXTRA = [[1, 1], [5, 1, 1], [1, 2, 3, 4], [4, 4, 4, 4], [1, 9, 2, 8]]
OPTIONS = {"ア": (A, 120), "イ": (A, 165), "ウ": (C, 95), "エ": (A, 95), "オ": (A, 40)}
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        got = total_bits(Array(DATA), cond)
        extra = [total_bits(Array(x), cond) for x in EXTRA]
        ok = got == b and got == model(DATA) and extra == [model(x) for x in EXTRA]
        notes[mark] = f"戻り値 {got}（b は {b}）、境界 {extra} / ハフマンの模範 {[model(x) for x in EXTRA]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print("模範:", model(DATA))
report(correct, notes)
