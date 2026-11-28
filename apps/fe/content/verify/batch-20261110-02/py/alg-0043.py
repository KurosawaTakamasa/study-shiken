# alg-0043：階段の上り方（1・2・3段）。空欄 a（式）と b（ways(6)）
from pseudo import Array, report
from itertools import product

def ways(n, a):
    dp = Array([1, 2, 4])
    for i in range(4, n + 1):
        dp.append(a(dp, i))
    return dp[n]

def brute(n):  # 全探索の正解
    cnt = 0
    def rec(r):
        nonlocal cnt
        if r == 0:
            cnt += 1; return
        for s in (1, 2, 3):
            if s <= r:
                rec(r - s)
    rec(n); return cnt

A2 = lambda dp, i: dp[i - 1] + dp[i - 2]
A3 = lambda dp, i: dp[i - 1] + dp[i - 2] + dp[i - 3]
OPTIONS = {"ア": (A2, 16), "イ": (A3, 13), "ウ": (A3, 24), "エ": (A3, 44)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    vals = [ways(n, a) for n in range(1, 10)]
    ok = vals == [brute(n) for n in range(1, 10)] and ways(6, a) == b
    notes[mark] = f"ways(1..9)={vals}, ways(6)={ways(6, a)}, b={b}"
    if ok:
        correct.append(mark)
print("全探索", [brute(n) for n in range(1, 10)])
report(correct, notes)
