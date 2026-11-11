"""
alg-0141（在庫の引当て：二つの注文が同じ商品のインスタンスを参照する）のトレース表を作るプログラム。
allocate を動かし，1回目・2回目の繰返しで注文を1件処理するごとに，
回目，i，注文の商品，qty，引当て数 n，処理後の x.stock と y.stock を出力する（引き当てなかった注文も出力する）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Item:
    def __init__(self, name, s):
        self.name = name
        self.stock = s


class Order:
    def __init__(self, item, q):
        self.item = item
        self.qty = q
        self.filled = 0


def allocate(orders, trace=None, second=True):
    """trace に (x, y) を渡すと，トレース表の行を出力する。second=False は2回目の繰返しを忘れた場合"""
    # 1回目：全部を引き当てられる注文だけを引き当てる
    for i in range(1, orders.length + 1):
        o = orders[i]
        if o.item.stock >= o.qty:
            n = o.qty
            o.filled = n
            o.item.stock -= n
            shown = n
        else:
            shown = "−"
        if trace:
            x, y = trace
            out(["1回目", i, o.item.name, o.qty, shown, x.stock, y.stock])
    if not second:
        return
    # 2回目：まだ引き当てていない注文に，残りの在庫を引き当てる
    for i in range(1, orders.length + 1):
        o = orders[i]
        if o.filled == 0:
            n = o.item.stock
            if n > o.qty:
                n = o.qty
            o.filled = n
            o.item.stock -= n
            shown = n
        else:
            shown = "−"
        if trace:
            x, y = trace
            out(["2回目", i, o.item.name, o.qty, shown, x.stock, y.stock])


def build(copy_items=False):
    """copy_items=True は，注文ごとに商品のインスタンスが別々にある（参照ではなく値をもつ）と誤解した場合"""
    x = Item("ペン", 5)
    y = Item("ノート", 3)

    def it(t):
        return Item(t.name, t.stock) if copy_items else t

    orders = Array([Order(it(x), 2), Order(it(y), 4), Order(it(x), 2), Order(it(x), 3), Order(it(y), 1)])
    return x, y, orders


def single_pass(orders):
    """1回の繰返しで，足りないときは残りを全部引き当てると読み違えた場合"""
    for i in range(1, orders.length + 1):
        o = orders[i]
        n = min(o.qty, o.item.stock)
        o.filled = n
        o.item.stock -= n


def filled(orders):
    return tuple(orders[i].filled for i in range(1, orders.length + 1))


x, y, orders = build()
allocate(orders, trace=(x, y))
result = filled(orders)
assert result == (2, 2, 2, 1, 1)

# 誤りの選択肢が，よくある読み違えから出る値であることを確かめる
_, _, o2 = build()
single_pass(o2)
assert filled(o2) == (2, 3, 2, 1, 0)
_, _, o3 = build(copy_items=True)
allocate(o3)
assert filled(o3) == (2, 3, 2, 3, 1)
_, _, o4 = build()
allocate(o4, second=False)
assert filled(o4) == (2, 0, 2, 0, 1)

choices = {"ア": (2, 3, 2, 1, 0), "イ": (2, 0, 2, 0, 1), "ウ": (2, 2, 2, 1, 1), "エ": (2, 3, 2, 3, 1)}
assert [k for k, v in choices.items() if v == result] == ["ウ"]
