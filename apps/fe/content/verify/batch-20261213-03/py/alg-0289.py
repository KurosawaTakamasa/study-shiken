# alg-0289：買い物かご（同じ名前は数量だけ加え、単価は最初のまま）
from pseudo import Array, report

class Item:
    def __init__(self, nm, pr, q):
        self.name, self.price, self.qty = nm, pr, q

class Cart:
    def __init__(self):
        self.items = Array([])
    def add(self, nm, pr, q):
        pos = 0
        for i in range(1, self.items.length + 1):
            if self.items[i].name == nm:
                pos = i
        if pos == 0:
            self.items.append(Item(nm, pr, q))
        else:
            self.items[pos].qty = self.items[pos].qty + q
    def count(self):
        return self.items.length
    def total(self):
        s = 0
        for i in range(1, self.items.length + 1):
            s += self.items[i].price * self.items[i].qty
        return s

c = Cart()
c.add("ペン", 120, 2)
c.add("ノート", 200, 1)
c.add("ペン", 100, 3)
c.add("消しゴム", 80, 2)
c.add("ノート", 200, 2)
got = (c.count(), c.total())

# 境界：空のかご
e = Cart()
assert (e.count(), e.total()) == (0, 0)

OPTIONS = {"ア": (3, 920), "イ": (3, 1260), "ウ": (3, 1360), "エ": (5, 1300)}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = (v == got)
    notes[m] = f"{v} / 実行結果 {got}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(m)
notes["ア"] += "：ペンの数量を加えずに数えた場合など"
notes["ウ"] += "：ペン5個を120円で計算した値。プログラムは単価を最初の120円のまま使う"
notes["エ"] += "：同じ名前でも要素を増やし、各単価で計算した値"
report(correct, notes)
