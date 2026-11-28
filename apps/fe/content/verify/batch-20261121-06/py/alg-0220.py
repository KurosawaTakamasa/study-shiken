# alg-0220：ちょうどの金額になる買い方の数。空欄 a・b を入れて countWays を実行し，総当たりと比べる。
from pseudo import div, mod, report

p, q, r = 120, 80, 50

def make(a, b):
    def countWays(total):
        cnt = 0
        for i in range(0, a(total) + 1):
            for j in range(0, div(total - p * i, q) + 1):
                rest = total - p * i - q * j
                if b(rest):
                    cnt += 1
        return cnt
    return countWays

def brute(total):
    return sum(1 for i in range(total // p + 1) for j in range(total // q + 1)
               for k in range(total // r + 1) if p * i + q * j + r * k == total)

A_M1 = lambda t: div(t, p) - 1
A_Q = lambda t: div(t, p)
B_MOD = lambda rest: mod(rest, r) == 0
B_GE = lambda rest: rest >= 0
OPTIONS = {
    "ア": (A_M1, B_MOD, 6), "イ": (A_Q, B_GE, 27), "ウ": (A_Q, B_MOD, 2),
    "エ": (A_Q, B_MOD, 7), "オ": (A_M1, B_GE, 26),
}
TESTS = [0, 50, 120, 200, 240, 360, 600, 1000]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    f = make(a, b)
    v600 = f(600)
    agree = all(f(t) == brute(t) for t in TESTS)
    ex200 = f(200)
    ok = agree and v600 == c and ex200 == 2
    notes[mark] = f"countWays(600)={v600}（選択肢 c={c}），countWays(200)={ex200}，総当たりと一致：{agree}"
    if ok:
        correct.append(mark)
report(correct, notes)
