# alg-0240：出現回数の小さい二つをまとめる符号の木（ハフマン）の全体のビット数
import heapq
from pseudo import Array, report

def total_bits(w, cond):
    n = w.length; total = 0
    for r in range(1, n):
        p = q = 0
        for k in range(1, n + 1):
            if w[k] != -1:
                if p == 0 or w[k] < w[p]:
                    q = p; p = k
                elif cond(w, k, q):
                    q = k
        s = w[p] + w[q]
        total += s
        w[p] = s; w[q] = -1
    return total

def ref(ws):
    h = list(ws); heapq.heapify(h); t = 0
    while len(h) > 1:
        a = heapq.heappop(h); b = heapq.heappop(h); t += a + b; heapq.heappush(h, a + b)
    return t

def c_noq(w, k, q): return w[k] < w[q]                  # q=0 のとき w[0] で範囲外
def c_q(w, k, q): return q == 0 or w[k] < w[q]          # or の左が真なら右は評価しない

OPTIONS = {"ア": (c_noq, 95), "イ": (c_q, 40), "ウ": (c_q, 95), "エ": (c_q, 120), "オ": (c_q, 165)}
W = [3, 8, 12, 5, 2, 10]
EXTRA = [[1, 2], [2, 1], [5, 5, 5], [1, 1, 1, 1], [9, 1, 2, 3]]
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        got = total_bits(Array(W), cond)
        extra = [total_bits(Array(e), cond) == ref(e) for e in EXTRA]
        ok = got == ref(W) == b and all(extra)
        notes[mark] = f"戻り値 {got}（ハフマンの正しい値 {ref(W)}），記述b={b}，追加の例が正しい={extra}"
    except Exception as e:
        ok = False; notes[mark] = f"実行時エラー：{e}（記述b={b}）"
    if ok: correct.append(mark)
report(correct, notes)
