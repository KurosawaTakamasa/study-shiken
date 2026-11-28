# alg-0195：段階ごとに単価が変わる水道料金。空欄 a の式を入れて fee を実行し，表から直接計算した料金と比べる
from pseudo import report


def expected(v):
    """表の説明どおりに，使用量を三つの部分に分けて計算した料金（正しい答え）"""
    p1 = min(v, 10)
    p2 = min(max(v - 10, 0), 20)
    p3 = max(v - 30, 0)
    return 800 + p1 * 50 + p2 * 120 + p3 * 200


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
# 問題文の例（35）と境界（0，1，10，11，30，31）を含む 0〜60 の全部で比べる
VS = list(range(0, 61))
correct, notes = [], {}
# 問題文の例：使用量 35 → 800 + 500 + 2400 + 1000 = 4700
assert expected(35) == 4700
for mark, (a, b) in OPTIONS.items():
    bad = [v for v in VS if fee(v, a) != expected(v)]
    f30 = fee(30, a)
    ok = not bad and f30 == b and expected(30) == b
    notes[mark] = f"fee(30)={f30}（期待 {expected(30)}），b={b}，表と合わない使用量 {bad[:5]}{'…' if len(bad) > 5 else ''}"
    if ok:
        correct.append(mark)
report(correct, notes)
