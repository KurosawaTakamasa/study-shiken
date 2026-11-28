# alg-0175：n を m 以下の正の整数の和で表す方法の数（分割数）を求める再帰
from functools import lru_cache
from itertools import combinations_with_replacement
from pseudo import report

def make_count(fa, fb, limit=200000):
    calls = [0]
    def count(n, m):
        calls[0] += 1
        if calls[0] > limit:
            raise RecursionError("再帰が終わらない")
        if n == 0:
            return 1
        if m == 0:
            return 0
        if m > n:
            return count(n, n)
        return count(*fa(n, m)) + count(*fb(n, m))
    def wrapped(n, m):
        calls[0] = 0
        return count(n, m)
    return wrapped

def spec(n, m):
    # 仕様どおりの数え上げ：m 以下の正の整数を（順序を気にせず）選んで和が n になる組を全部数える
    if n == 0:
        return 1
    total = 0
    for parts in range(1, n + 1):
        for c in combinations_with_replacement(range(1, m + 1), parts):
            if sum(c) == n:
                total += 1
    return total

assert spec(4, 4) == 5 and spec(4, 2) == 3   # 問題文の例
CASES = [(n, m) for n in range(0, 9) for m in range(0, 9)]
OPTIONS = {
    "ア": (lambda n, m: (n - m, m), lambda n, m: (n, m - 1)),
    "イ": (lambda n, m: (n - m, m), lambda n, m: (n - 1, m - 1)),
    "ウ": (lambda n, m: (n - m, m - 1), lambda n, m: (n, m - 1)),
    "エ": (lambda n, m: (n - m, m - 1), lambda n, m: (n - 1, m - 1)),
    "オ": (lambda n, m: (n - 1, m), lambda n, m: (n, m - 1)),
}
correct, notes = [], {}
for mark, (fa, fb) in OPTIONS.items():
    count = make_count(fa, fb)
    bad = None
    for n, m in CASES:
        try:
            r = count(n, m)
        except RecursionError as e:
            bad = f"count({n},{m}) で再帰が終わらない"; break
        if r != spec(n, m):
            bad = f"count({n},{m}) が {r}（正しくは {spec(n, m)}）"; break
    ex = []
    for n, m in [(4, 4), (4, 2)]:
        try:
            ex.append(count(n, m))
        except RecursionError:
            ex.append("終わらない")
    notes[mark] = f"例 count(4,4), count(4,2) → {ex}／" + ("0≦n,m≦8 の全組で正しい" if not bad else bad)
    if not bad:
        correct.append(mark)
for k in notes: print(k, notes[k])
report(correct, notes)
