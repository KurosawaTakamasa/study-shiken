# alg-0162：子部品を組み込む部品の価格。screw は leg と top で共有され、最後に price を 20 に変える。
# 空欄 a の3種類の式をそれぞれ cost に入れて tableCost を実行し、(a, b) の組が正しいかを確かめる。
from pseudo import Array, report

class Part:
    def __init__(self, p):
        self.price = p
        self.children = Array([])   # 要素数0の配列
        self.qty = Array([])

    def add(self, c, k):
        self.children.append(c)
        self.qty.append(k)

A_EXPR = {
    "cost×qty": lambda self, i: self.children[i].cost() * self.qty[i],
    "price×qty": lambda self, i: self.children[i].price * self.qty[i],
    "cost": lambda self, i: self.children[i].cost(),
}

def table_cost(a_key):
    def cost(self):
        s = self.price
        for i in range(1, self.children.length + 1):
            s = s + A_EXPR[a_key](self, i)
        return s
    Part.cost = cost
    screw = Part(10)
    leg = Part(300); leg.add(screw, 4)
    top = Part(2000); top.add(screw, 8)
    table = Part(500); table.add(top, 1); table.add(leg, 4)
    screw.price = 20                       # 参照を共有しているので leg・top の中の screw も 20 円になる
    return table.cost()

results = {k: table_cost(k) for k in A_EXPR}
print(results)

# 子部品のない部品・入れ子1段の確認（cost×qty の定義どおりか）
def cost_ok(self):
    s = self.price
    for i in range(1, self.children.length + 1):
        s += self.children[i].cost() * self.qty[i]
    return s
Part.cost = cost_ok
x = Part(7); assert x.cost() == 7
y = Part(1); y.add(x, 3); assert y.cost() == 22

OPTIONS = {
    "ア": ("cost×qty", 4180), "イ": ("cost×qty", 3940), "ウ": ("price×qty", 3700),
    "エ": ("cost", 2840), "オ": ("price×qty", 3940),
}
# 正しい a は「子部品1個の価格（子部品の子も含む）× 個数」の cost×qty（表の cost の説明から）
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = results[a]
    ok = (a == "cost×qty" and got == b)
    if ok:
        correct.append(mark)
    notes[mark] = f"a={a} で実行すると {got}、b={b}：" + ("一致" if ok else ("a が孫の部品や個数を数えない式" if a != "cost×qty" else f"b が実行結果 {got} と違う（screw を10円のまま計算すると {b} になるか確認）"))
# 参考：screw を 10 円のままにした値
Part.cost = cost_ok
screw = Part(10); leg = Part(300); leg.add(screw, 4); top = Part(2000); top.add(screw, 8)
table = Part(500); table.add(top, 1); table.add(leg, 4)
print("screw を10円のままにした値:", table.cost())
report(correct, notes)
