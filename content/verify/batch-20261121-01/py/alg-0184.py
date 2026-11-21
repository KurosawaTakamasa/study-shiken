# alg-0184：分数の和を約分する。空欄 a・b に各選択肢を入れて実行し、fractions.Fraction の結果と比べる。
from fractions import Fraction
from pseudo import div, mod, report

def gcd(x, y):
    while y != 0:
        r = mod(x, y); x = y; y = r
    return x

def add_fraction(a, b, c, d, fa, fb):
    num = fa(a, b, c, d)
    den = b * d
    g = fb(num, den, b, d)
    return [div(num, g), div(den, g)]

A1 = lambda a, b, c, d: a * d + b * c
A2 = lambda a, b, c, d: a + c
A3 = lambda a, b, c, d: a * b + c * d
G1 = lambda num, den, b, d: gcd(b, d)
G2 = lambda num, den, b, d: gcd(num, den)
OPTIONS = {"ア": (A1, G1, [14, 30]), "イ": (A2, G2, [1, 15]), "ウ": (A1, G2, [7, 60]),
           "エ": (A1, G2, [7, 15]), "オ": (A3, G2, [3, 5]), "カ": (A1, G2, [1, 4])}
CASES = [(1, 6, 3, 10), (1, 2, 1, 2), (1, 3, 1, 6), (2, 5, 3, 7), (1, 1, 1, 1)]
correct, notes = [], {}
for m, (fa, fb, c) in OPTIONS.items():
    got = [add_fraction(*x, fa, fb) for x in CASES]
    exp = []
    for a, b, cc, d in CASES:
        f = Fraction(a, b) + Fraction(cc, d); exp.append([f.numerator, f.denominator])
    val = got[0]
    ok = got == exp and val == c
    notes[m] = f"結果 {got}／正しい既約分数 {exp}、addFraction(1,6,3,10) → {val}、c の選択肢 {c}"
    if ok:
        correct.append(m)
report(correct, notes)
