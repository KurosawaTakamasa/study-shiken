# alg-0312：100倍した整数での掛け算と四捨五入。Fraction で正しい値を求めて，多数の x,y と比べる。
from fractions import Fraction
from pseudo import div, report

def expected(x, y):
    v = Fraction(x, 100) * Fraction(y, 100)          # 表している数どうしの積
    return int(v * 100 + Fraction(1, 2))             # 小数第3位を四捨五入して100倍（0以上）

OPTIONS = {"ア": (50, 100), "イ": (50, 10000), "ウ": (5000, 100), "エ": (5000, 10000)}
def mul(x, y, a, b):
    return div(x * y + a, b)

correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    bad = [(x, y) for x in range(0, 600, 7) for y in range(0, 600, 11) if mul(x, y, a, b) != expected(x, y)]
    sub = mul(1235, 250, a, b)
    pr = mul(sub, 110, a, b)
    ok = not bad
    notes[m] = f"例 1235×250 → {sub}，税込み {pr}；" + ("全テスト一致" if ok else f"不一致 {len(bad)} 件（例 {bad[0]}: {mul(*bad[0], a, b)} ≠ {expected(*bad[0])}）")
    if ok:
        correct.append(m)
print("例の期待値：12.35円×2.5 =", expected(1235, 250), "税込み", expected(expected(1235, 250), 110))
report(correct, notes)
