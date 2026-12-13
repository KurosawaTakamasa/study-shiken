# alg-0296：n 進数の文字列を10進数に
from pseudo import Array, report

def digitOf(ch):
    return int(ch) if ch.isdigit() else ord(ch) - ord("A") + 10

def toDecimal(s, n, a):
    v = 0
    for i in range(1, s.length + 1):
        d = digitOf(s[i])
        v = a(v, d, n)
    return v

A = {"v+d×n": lambda v, d, n: v + d * n, "(v+d)×n": lambda v, d, n: (v + d) * n, "v×n+d": lambda v, d, n: v * n + d}
CASES = [(["3", "A", "1"], 12), (["0"], 2), (["Z"], 36), (["1", "0", "1"], 2), (["F", "F"], 16), (["1", "Z", "0"], 36)]
OPTIONS = {"ア": ("v+d×n", 168), "イ": ("(v+d)×n", 6636), "ウ": ("v×n+d", 267), "エ": ("v×n+d", 553)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    allok = all(toDecimal(Array(s), n, A[a]) == int("".join(s), n) for s, n in CASES)
    got = toDecimal(Array(["3", "A", "1"]), 12, A[a])
    ok = allok and got == b
    notes[m] = f"a={a}：全ケースで int(s,n) と一致={allok}、例の戻り値={got}、b={b}"
    if ok: correct.append(m)
report(correct, notes)
