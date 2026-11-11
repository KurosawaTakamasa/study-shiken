# alg-0141：二段階の在庫の引当て（同じ Item を複数の Order が参照）
from pseudo import Array, report

class Item:
    def __init__(self, nm, s): self.name, self.stock = nm, s
class Order:
    def __init__(self, it, q): self.item, self.qty, self.filled = it, q, 0

def allocate(orders):
    for i in range(1, orders.length + 1):
        o = orders[i]
        if o.item.stock >= o.qty:
            o.filled = o.qty
            o.item.stock -= o.qty
    for i in range(1, orders.length + 1):
        o = orders[i]
        if o.filled == 0:
            n = o.item.stock
            if n > o.qty: n = o.qty
            o.filled = n
            o.item.stock -= n

def main(shared=True):
    x, y = Item("ペン", 5), Item("ノート", 3)
    def it(base):  # shared=False は「注文ごとに在庫が別」と誤読した場合
        return base if shared else Item(base.name, base.stock)
    orders = Array([Order(it(x), 2), Order(it(y), 4), Order(it(x), 2), Order(it(x), 3), Order(it(y), 1)])
    allocate(orders)
    return [o.filled for o in orders]

got = main(); alt = main(shared=False)
OPTIONS = {"ア": [2, 3, 2, 1, 0], "イ": [2, 0, 2, 0, 1], "ウ": [2, 2, 2, 1, 1], "エ": [2, 3, 2, 3, 1]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。参照を共有しないと誤読すると {alt}）"
    if ok: correct.append(m)
report(correct, notes)
