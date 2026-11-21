# alg-0185：料金の計算を包み重ねる Fee。空欄 a（x に入れる値）と b（f1〜f3 の出力）を実行で確かめる。
from pseudo import div, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
ROWS = [("inner.amount()", "687，800，1000"), ("inner.amount()", "687，762，687"),
        ("inner.amount()", "800，687，762"), ("inner.amount()", "800，800，800"),
        ("inner.value", "375，800，1000"), ("inner.value", "687，800，1000")]

class Fee:
    def __init__(self, k, v, f, mode):
        self.kind, self.value, self.inner, self.mode = k, v, f, mode
    def amount(self):
        if self.kind == 1:
            return self.value
        x = self.inner.amount() if self.mode == "inner.amount()" else self.inner.value
        if self.kind == 2:
            return div(x * (100 + self.value), 100)
        elif self.kind == 3:
            return x - self.value
        elif x < self.value:
            return self.value
        return x

# 表1の定義どおりに、内側の金額から順に計算した正しい値（プログラムとは別に手で式を書く）
#   f1：850 →下限800で 850 →値引きで 550 →25%増しで 687
#   f2：850 →25%増しで 1062 →値引きで 762 →下限800で 800
#   f3：850 →値引きで 550 →下限800で 800 →25%増しで 1000
def spec():
    up = lambda v: (v * 125) // 100
    f1 = up(max(850, 800) - 300)
    f2 = max(up(850) - 300, 800)
    f3 = up(max(850 - 300, 800))
    return f"{f1}，{f2}，{f3}"
SPEC = spec()

def run(mode):
    F = lambda k, v, f: Fee(k, v, f, mode)
    f1 = F(2, 25, F(3, 300, F(4, 800, F(1, 850, None))))
    f2 = F(4, 800, F(3, 300, F(2, 25, F(1, 850, None))))
    f3 = F(2, 25, F(4, 800, F(3, 300, F(1, 850, None))))
    return "，".join(str(f.amount()) for f in (f1, f2, f3))

# 境界：基本料金だけ（kind 1）なら value をそのまま返す
assert Fee(1, 123, None, "inner.amount()").amount() == 123

correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    try:
        got = run(a)
        ok = got == b and got == SPEC
        notes[mark] = f"a={a} のとき出力 {got}（解答群の b は {b}、表1の定義どおりの値は {SPEC}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
