# alg-0280 約数の和：a の各候補で divSum を実行し、素直な計算と比べる。b は divSum(36)
from pseudo import div, mod, report

def divSum(n, cond):
    s = 1; i = 2
    while i * i <= n:
        if mod(n, i) == 0:
            s += i
            if cond(n, i):
                s += div(n, i)
        i += 1
    return s

def naive(n): return sum(d for d in range(1, n) if n % d == 0)

A1 = lambda n, i: i != div(n, i)
A2 = lambda n, i: i != mod(n, i)
OPTIONS = {"ア": (A1, 49), "イ": (A1, 55), "ウ": (A1, 61), "エ": (A2, 49), "オ": (A2, 55), "カ": (A2, 61)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [n for n in range(2, 500) if divSum(n, a) != naive(n)]
    v36 = divSum(36, a)
    perfect = [n for n in range(2, 10000) if divSum(n, a) == n]
    ok = not bad and v36 == b
    notes[mark] = f"divSum(36)={v36}（b={b}）、合わない n の例 {bad[:5]}、完全数と判定 {perfect[:6]}"
    if ok: correct.append(mark)
report(correct, notes)
