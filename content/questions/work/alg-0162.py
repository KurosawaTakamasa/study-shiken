"""
alg-0162（子の部品をもつ部品の価格の合計：再帰的なメソッドの呼出し）のトレース表を作るプログラム。
空欄 a に正解（children[i].cost() × qty[i]）を入れて，各部品の cost() の値を，
screw.price を 20 に変える前と後について求め，部品ごとにトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


EXPRS = {
    "children[i].cost() × qty[i]": lambda c, k, mode: c.cost(mode) * k,
    "children[i].price × qty[i]": lambda c, k, mode: c.price * k,
    "children[i].cost()": lambda c, k, mode: c.cost(mode),
}


class Part:
    def __init__(self, p):
        self.price = p
        self.children = []
        self.qty = []

    def add(self, c, k):
        self.children.append(c)
        self.qty.append(k)

    def cost(self, mode):
        s = self.price
        for c, k in zip(self.children, self.qty):
            s += EXPRS[mode](c, k, mode)
        return s


def build():
    screw = Part(10)
    leg = Part(300)
    leg.add(screw, 4)
    top = Part(2000)
    top.add(screw, 8)
    table = Part(500)
    table.add(top, 1)
    table.add(leg, 4)
    return screw, leg, top, table


def run(mode, trace=False):
    parts = build()
    before = [p.cost(mode) for p in parts]
    parts[0].price = 20
    after = [p.cost(mode) for p in parts]
    if trace:
        for name, x, y in zip(("screw", "leg", "top", "table"), before, after):
            emit([name, x, y])
    return before[3], after[3]


assert run("children[i].cost() × qty[i]", trace=True) == (3940, 4180)


def expected_total(parts_price):
    """部品表を数え上げて求める（確かめ用の別の方法）。screw は leg 4個分に4本ずつ＋top に8本"""
    screw = parts_price
    return 500 + (2000 + 8 * screw) + 4 * (300 + 4 * screw)


CHOICES = {
    "ア": ("children[i].cost() × qty[i]", 4180),
    "イ": ("children[i].cost() × qty[i]", 3940),
    "ウ": ("children[i].price × qty[i]", 3700),
    "エ": ("children[i].cost()", 2840),
    "オ": ("children[i].price × qty[i]", 3940),
}


def ok(a, b):
    v1, v2 = run(a)
    return v1 == expected_total(10) and v2 == expected_total(20) and b == v2


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
