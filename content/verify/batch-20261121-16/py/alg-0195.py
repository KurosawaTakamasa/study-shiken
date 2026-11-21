# alg-0195：段階ごとに単価が変わる水道料金。空欄 a に各選択肢を入れ，表から作った正しい料金と全使用量で比べる。
from pseudo import report

def reference(v):
    """表の三つの部分に分けて計算した正しい料金"""
    f = 800
    f += min(v, 10) * 50
    f += max(0, min(v, 30) - 10) * 120
    f += max(0, v - 30) * 200
    return f

def fee(v, a):
    f = 800
    if v <= 10:
        f = f + v * 50
    elif v <= 30:
        f = f + a(v)
    else:
        f = f + 2900 + (v - 30) * 200
    return f

OPTIONS = {
    "ア": (lambda v: v * 120, 4400),
    "イ": (lambda v: (v - 10) * 120, 3200),
    "ウ": (lambda v: 500 + (v - 10) * 120, 3700),
    "エ": (lambda v: 500 + (v - 11) * 120, 3580),
}
assert reference(35) == 800 + 500 + 2400 + 1000   # 問題文の例（使用量35）
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    bad = [v for v in range(0, 61) if fee(v, a) != reference(v)]
    f30 = fee(30, a)
    ok = not bad and f30 == b
    notes[m] = f"0〜60で料金が違う使用量 {bad[:5]}（{len(bad)}個）, fee(30)={f30}, b={b}"
    if ok:
        correct.append(m)
report(correct, notes)
