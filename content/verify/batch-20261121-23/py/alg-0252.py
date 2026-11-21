# alg-0252：「*」を山の形に出力する
from pseudo import report

def pyramid(n, a, b):
    lines = []
    for i in range(1, n + 1):
        line = ""
        for j in range(1, a(n, i) + 1):   # 終わりの値が始めより小さければ0回
            line += "."
        for j in range(1, b(n, i) + 1):
            line += "*"
        lines.append(line)
    return lines

EX4 = ["...*", "..***", ".*****", "*******"]
OPTIONS = {
    "ア": (lambda n, i: i - 1, lambda n, i: 2 * i - 1, (15, 36)),
    "イ": (lambda n, i: n - i, lambda n, i: i, (15, 21)),
    "ウ": (lambda n, i: n - i, lambda n, i: 2 * i + 1, (15, 48)),
    "エ": (lambda n, i: n - i, lambda n, i: 2 * i - 1, (21, 36)),
    "オ": (lambda n, i: n - i, lambda n, i: 2 * i - 1, (15, 36)),
}

def shape_ok(a, b):   # 例（n=4）と、n=1（"*" 1個）の形が合うか
    return pyramid(4, a, b) == EX4 and pyramid(1, a, b) == ["*"]

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    out6 = "".join(pyramid(6, a, b))
    counts = (out6.count("."), out6.count("*"))
    ok = shape_ok(a, b) and counts == c
    notes[mark] = f"n=4 の出力 {pyramid(4, a, b)}、形の一致 {shape_ok(a, b)}、pyramid(6) の空白・* の個数 {counts}（記述 c={c}）"
    if ok:
        correct.append(mark)
report(correct, notes)
