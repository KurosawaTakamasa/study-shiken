# alg-0270：数字の並びの読み方の数（再帰）と呼出し回数
import itertools
from pseudo import Array, report

def make(digits, a_val, b):
    calls = [0]
    n = digits.length
    def ways(p):
        calls[0] += 1
        if p > n:
            return a_val
        if digits[p] == 0:
            return 0
        total = ways(p + 1)
        if p + 1 <= n:
            if b(digits, p):
                total = total + ways(p + 2)
        return total
    return ways, calls

def brute(ds):   # 区切り方を全部数える
    s = "".join(map(str, ds))
    def f(i):
        if i == len(s): return 1
        r = 0
        if s[i] != "0":
            r += f(i + 1)
            if i + 1 < len(s) and 10 <= int(s[i:i+2]) <= 26:
                r += f(i + 2)
        return r
    return f(0)

B1 = lambda d, p: d[p] * 10 + d[p + 1] <= 26
B2 = lambda d, p: d[p] * 10 + d[p + 1] < 26
B3 = lambda d, p: (d[p] <= 2) and (d[p + 1] <= 6)
B4 = lambda d, p: d[p] <= 2
OPTIONS = {"ア": (0, B1, 0, 13), "イ": (1, B2, 2, 10), "ウ": (1, B1, 3, 13),
           "エ": (1, B3, 3, 13), "オ": (1, B4, 6, 16)}
CASES = [list(p) for L in range(1, 6) for p in itertools.product(range(10), repeat=L) if L <= 3 or p[0] in (1, 2)]

correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        ways, calls = make(Array([1, 2, 6, 2, 7]), a, b)
        r = ways(1)
        ex_ways, _ = make(Array([1, 1, 0]), a, b)
        ex = ex_ways(1)
        bad = []
        for cs in CASES:
            w, _ = make(Array(cs), a, b)
            if w(1) != brute(cs):
                bad.append(cs)
        ok = not bad and ex == 1 and r == c and calls[0] == d
        notes[mark] = (f"{{1,2,6,2,7}}→戻り値 {r}, 呼出し {calls[0]}回（選択肢 c={c}, d={d}）, 例{{1,1,0}}→{ex}, "
                       f"全探索との不一致 {len(bad)}件" + (f"（例 {bad[0]}）" if bad else ""))
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
