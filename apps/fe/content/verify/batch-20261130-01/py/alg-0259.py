# alg-0259：割り勘で幹事が払う額
from pseudo import div, mod, report


def expected(total, n):
    p = div(div(total, n), 100) * 100
    return total - p * (n - 1)  # 仕様の定義：合計から幹事以外 n−1 人分を引いた残り


OPTIONS = {
    "ア": lambda total, n, p: p * (n - 1),
    "イ": lambda total, n, p: total - p,
    "ウ": lambda total, n, p: total - p * n,
    "エ": lambda total, n, p: p + mod(total, n),
    "オ": lambda total, n, p: total - p * (n - 1),
}


def organizer_pays(total, n, f):
    p = div(total, n)
    p = div(p, 100) * 100
    return f(total, n, p)


CASES = [(10000, 3), (10000, 4), (12345, 5), (200, 2), (999, 9), (5099, 2), (100000, 7)]
correct, notes = [], {}
for mark, f in OPTIONS.items():
    got = [organizer_pays(t, n, f) for t, n in CASES]
    exp = [expected(t, n) for t, n in CASES]
    ex_ok = organizer_pays(10000, 3, f) == 3400
    ok = ex_ok and got == exp
    notes[mark] = f"例(10000,3)→{organizer_pays(10000, 3, f)}、各ケース {got}（期待 {exp}）"
    if ok:
        correct.append(mark)
report(correct, notes)
