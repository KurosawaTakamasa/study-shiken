# alg-0185：料金の計算を包み重ねる Fee クラス。空欄 a（内側の金額の求め方）と b（main の出力）の組合せ
from pseudo import Array, div, report  # 配列はこの問題に出ない（Fee は参照で連結する）

class Fee:
    def __init__(self, k, v, f, a):
        self.kind, self.value, self.inner, self.a = k, v, f, a
    def amount(self):
        if self.kind == 1:
            return self.value
        x = self.a(self)                       # x ← {{a}}
        if self.kind == 2:
            return div(x * (100 + self.value), 100)
        elif self.kind == 3:
            return x - self.value
        elif x < self.value:
            return self.value
        return x


def spec(k, v, inner_amount):
    # 表1の仕様どおりの金額（内側の金額 inner_amount に対する計算）
    if k == 2: return div(inner_amount * (100 + v), 100)
    if k == 3: return inner_amount - v
    if k == 4: return v if inner_amount < v else inner_amount

def build(a, layers):
    # layers は内側から外側への (kind, value) の並び
    f = Fee(1, layers[0][1], None, a)
    for k, v in layers[1:]:
        f = Fee(k, v, f, a)
    return f

def spec_amount(layers):
    amt = layers[0][1]
    for k, v in layers[1:]:
        amt = spec(k, v, amt)
    return amt

A = {"inner.amount()": lambda s: s.inner.amount(), "inner.value": lambda s: s.inner.value}
OPTIONS = {
    "ア": ("inner.amount()", [687, 800, 1000]),
    "イ": ("inner.amount()", [687, 762, 687]),
    "ウ": ("inner.amount()", [800, 687, 762]),
    "エ": ("inner.amount()", [800, 800, 800]),
    "オ": ("inner.value", [375, 800, 1000]),
    "カ": ("inner.value", [687, 800, 1000]),
}
# プログラム2（内側から外側へ）
MAIN = [
    [(1, 850), (4, 800), (3, 300), (2, 25)],   # f1
    [(1, 850), (2, 25), (3, 300), (4, 800)],   # f2
    [(1, 850), (3, 300), (4, 800), (2, 25)],   # f3
]
# 仕様の確かめ用（境界：1段だけ、2段以上の重ね、下限ちょうど）
EXTRA = [
    [(1, 100), (2, 10)],
    [(1, 1000), (3, 300), (3, 200)],
    [(1, 799), (4, 800), (2, 10)],
    [(1, 800), (4, 800)],
] + MAIN

correct, notes = [], {}
for mark, (aname, b) in OPTIONS.items():
    a = A[aname]
    got_main = [build(a, L).amount() for L in MAIN]
    spec_ok = all(build(a, L).amount() == spec_amount(L) for L in EXTRA)
    ok = spec_ok and got_main == b
    notes[mark] = f"a={aname}: main の出力 {got_main}，表1どおり={spec_ok}，b={b}"
    if ok:
        correct.append(mark)
report(correct, notes)
