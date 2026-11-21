# alg-0184：分数の和の約分。空欄 a・b を入れて実行し、Fraction で求めた正しい答えと比べる。
from fractions import Fraction
from pseudo import div, mod, report

def gcd(x, y):
    while y != 0:
        r = mod(x, y); x = y; y = r
    return x

def addFraction(a, b, c, d, fa, fb):
    num = fa(a, b, c, d)
    den = b * d
    g = fb(num, den, b, d)
    return [div(num, g), div(den, g)]

FA1 = lambda a, b, c, d: a + c
FA2 = lambda a, b, c, d: a * d + b * c
FA3 = lambda a, b, c, d: a * b + c * d
FB1 = lambda num, den, b, d: gcd(num, den)
FB2 = lambda num, den, b, d: gcd(b, d)
OPTIONS = {"ア": (FA1, FB1, [1, 15]), "イ": (FA2, FB2, [14, 30]), "ウ": (FA2, FB1, [7, 60]),
           "エ": (FA2, FB1, [1, 4]), "オ": (FA2, FB1, [7, 15]), "カ": (FA3, FB1, [3, 5])}
CASES = [(1, 6, 3, 10), (1, 2, 1, 2), (1, 1, 1, 1), (2, 3, 5, 7), (1, 4, 1, 4)]
def truth(a, b, c, d):
    f = Fraction(a, b) + Fraction(c, d); return [f.numerator, f.denominator]
correct, notes = [], {}
for mark, (fa, fb, c) in OPTIONS.items():
    got = [addFraction(*x, fa, fb) for x in CASES]
    exp = [truth(*x) for x in CASES]
    ok = got == exp and got[0] == c
    notes[mark] = f"結果 {got}／正しい値 {exp}／例の出力 {got[0]}、選択肢の c={c} → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
