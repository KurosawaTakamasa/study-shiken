# alg-0162 の検証：Part クラスを書き直し，空欄 a の各候補で tableCost を実行する。
# screw は leg と top で同じインスタンスを共有するので，最後の screw.price ← 20 が両方に効く。
from pseudo import Array, report

class Part:
    def __init__(self, p, a_expr):
        self.price = p
        self.children = Array([])
        self.qty = Array([])
        self.a_expr = a_expr
    def add(self, c, k):
        self.children.append(c)
        self.qty.append(k)
    def cost(self):
        s = self.price
        for i in range(1, self.children.length + 1):
            s = s + self.a_expr(self, i)
        return s

A = {
    "cost×qty": lambda self, i: self.children[i].cost() * self.qty[i],
    "price×qty": lambda self, i: self.children[i].price * self.qty[i],
    "cost": lambda self, i: self.children[i].cost(),
}

def table_cost(a_expr):
    mk = lambda p: Part(p, a_expr)
    screw = mk(10)
    leg = mk(300); leg.add(screw, 4)
    top = mk(2000); top.add(screw, 8)
    table = mk(500); table.add(top, 1); table.add(leg, 4)
    screw.price = 20
    return table.cost()

# 手計算の確認：天板 2000+8×20=2160，脚 300+4×20=380，机 500+2160+4×380=4180
results = {k: table_cost(f) for k, f in A.items()}
print(results)
OPTIONS = {
    "ア": ("cost×qty", 4180),
    "イ": ("cost×qty", 3940),
    "ウ": ("price×qty", 3700),
    "エ": ("cost", 2840),
    "オ": ("price×qty", 3940),
}
# 条件：a は「組み込む全ての子部品の価格の合計」を正しく求める式であること。
# 孫部品（ねじ）まで含めるには cost()，個数を掛けるには qty が必要。
# 正しい a の判定は，部品の構成から直接数えた価格（参照の共有を考えた値）と一致するかで行う。
expected = 500 + 1 * (2000 + 8 * 20) + 4 * (300 + 4 * 20)
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = results[a]
    ok_a = (got == expected)
    ok_b = (b == got)
    notes[mark] = f"a={a} で実行すると {got}（直接数えた値 {expected}）／b={b}"
    if ok_a and ok_b:
        correct.append(mark)
report(correct, notes)
