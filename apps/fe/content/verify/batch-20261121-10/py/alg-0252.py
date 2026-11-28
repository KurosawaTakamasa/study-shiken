# alg-0252：山の形の出力
from pseudo import report

def pyramid(n, a, b):
    lines = []
    sp = st = 0
    for i in range(1, n + 1):
        s = ""
        for j in range(1, a(n, i) + 1):
            s += "."; sp += 1
        for j in range(1, b(n, i) + 1):
            s += "*"; st += 1
        lines.append(s)
    return lines, sp, st

EX4 = ["...*", "..***", ".*****", "*******"]
OPTIONS = {
    "ア": (lambda n, i: i - 1, lambda n, i: 2 * i - 1, (15, 36)),
    "イ": (lambda n, i: n - i, lambda n, i: i, (15, 21)),
    "ウ": (lambda n, i: n - i, lambda n, i: 2 * i - 1, (21, 36)),
    "エ": (lambda n, i: n - i, lambda n, i: 2 * i - 1, (15, 36)),
    "オ": (lambda n, i: n - i, lambda n, i: 2 * i + 1, (15, 48)),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    lines4, _, _ = pyramid(4, a, b)
    lines1, _, _ = pyramid(1, a, b)
    _, sp6, st6 = pyramid(6, a, b)
    ok = lines4 == EX4 and lines1 == ["*"] and (sp6, st6) == c
    notes[mark] = f"n=4 の出力 {lines4}／n=1 {lines1}／n=6 の空白・* の合計 {(sp6, st6)}／c の記述 {c}"
    if ok:
        correct.append(mark)
report(correct, notes)
