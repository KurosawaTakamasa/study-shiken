# alg-0307：換算点。全ての raw(0..100)・bonus(0..20) で，期待値（上限100・3/4倍・小数第1位四捨五入）と比べる。
from fractions import Fraction
from pseudo import div, report

def expected(raw, bonus):
    s = min(raw + bonus, 100)
    x = Fraction(3 * s, 4)
    return int(x + Fraction(1, 2))   # 0 以上なので floor(x + 0.5) が四捨五入

A = {"100": lambda raw, s: 100, "raw": lambda raw, s: raw}
B = {"(3s+2)÷4": lambda s: div(s * 3 + 2, 4),
     "(3s+3)÷4": lambda s: div(s * 3 + 3, 4),
     "3s÷4+1": lambda s: div(s * 3, 4) + 1}
OPTIONS = {"ア": ("100", "(3s+2)÷4"), "イ": ("100", "(3s+3)÷4"), "ウ": ("100", "3s÷4+1"),
           "エ": ("raw", "(3s+2)÷4"), "オ": ("raw", "(3s+3)÷4"), "カ": ("raw", "3s÷4+1")}

def convert(raw, bonus, a, b):
    s = raw + bonus
    if s > 100:
        s = a(raw, s)
    return b(s)

print("例 65,5 の期待値", expected(65, 5))
correct, notes = [], {}
for m, (ka, kb) in OPTIONS.items():
    bad = [(r, bo, convert(r, bo, A[ka], B[kb]), expected(r, bo))
           for r in range(101) for bo in range(21)
           if convert(r, bo, A[ka], B[kb]) != expected(r, bo)]
    ex = convert(65, 5, A[ka], B[kb])
    if not bad:
        correct.append(m)
        notes[m] = f"全 2121 通りで一致（例 65,5 → {ex}）"
    else:
        notes[m] = f"不一致 {len(bad)} 通り。最初の例 (raw,bonus,結果,期待)={bad[0]}，例 65,5 → {ex}"
report(correct, notes)
