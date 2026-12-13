"""
alg-0289（買い物かごのクラス：同じ商品は数量を加え，合計金額を求める）のトレース表を作るプログラム。
手続 main を動かし，add を1回呼び出すたびに，かごの中身（商品名・単価・数量）と要素数を，
最後に count() と total() の値を，トレース表の1行として出力します。
あわせて，誤りの選択肢の値が，それぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Item:
    def __init__(self, name, price, qty):
        self.name = name
        self.price = price
        self.qty = qty


class Cart:
    """mode：None は問題のプログラムどおり。
    "overwrite" は数量を加えずに置き換えたとき，"price" は単価も後の値に変えたとき，
    "append" は同じ商品でも別の要素として追加したとき（どれも取り違え）"""

    def __init__(self, mode=None):
        self.items = []          # 擬似言語では要素番号 1 から。ここでは pos − 1 で読み書きする
        self.mode = mode

    def add(self, nm, pr, q):
        pos = 0
        for i in range(1, len(self.items) + 1):
            if self.items[i - 1].name == nm:
                pos = i
        if pos == 0 or self.mode == "append":
            self.items.append(Item(nm, pr, q))
        elif self.mode == "overwrite":
            self.items[pos - 1].qty = q
        else:
            self.items[pos - 1].qty = self.items[pos - 1].qty + q
            if self.mode == "price":
                self.items[pos - 1].price = pr

    def count(self):
        return len(self.items)

    def total(self):
        s = 0
        for i in range(1, len(self.items) + 1):
            s = s + self.items[i - 1].price * self.items[i - 1].qty
        return s


CALLS = [("ペン", 120, 2), ("ノート", 200, 1), ("ペン", 100, 3), ("消しゴム", 80, 2), ("ノート", 200, 2)]


def main(mode=None, trace=False):
    c = Cart(mode)
    for nm, pr, q in CALLS:
        c.add(nm, pr, q)
        if trace:
            inside = "，".join(f"{it.name}（{it.price}円）×{it.qty}" for it in c.items)
            emit([f'c.add("{nm}", {pr}, {q})', inside, c.count()])
    if trace:
        emit(["出力", f"合計 {c.total()}", c.count()])
    return f"{c.count()}，{c.total()}"


CORRECT = main(trace=True)
assert CORRECT == "3，1360"
CHOICES = {"ア": "3，920", "イ": "3，1260", "ウ": "3，1360", "エ": "5，1300"}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
assert main("overwrite") == CHOICES["ア"]
assert main("price") == CHOICES["イ"]
assert main("append") == CHOICES["エ"]
assert len(set(CHOICES.values())) == 4
