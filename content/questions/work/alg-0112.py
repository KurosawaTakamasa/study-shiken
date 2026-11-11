"""
alg-0112（基準値による単方向リストの安定な分割）のトレース表を作るプログラム。
リスト 6 → 2 → 8 → 5 → 1 → 9 → 3 に対して partition(listHead, 5) を動かし，while の繰返しの1回ごとに，
p.val・つないだ側・s.val・g.val を出力する（s，g がダミーの要素を指すときは「−」）。
あわせて，解答群のすべての組合せを試し，正解の組合せだけが仕様どおりに動くことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, x):
        self.val = x
        self.next = None


def build(values):
    head = None
    for v in reversed(values):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_list(head, limit=50):
    """先頭からたどった値の並び。循環していたら None を返す"""
    res = []
    while head is not None:
        res.append(head.val)
        head = head.next
        if len(res) > limit:
            return None
    return res


def show(values):
    """リストの値の並びを「1 → 2 → 3」の形の文字列にする"""
    return " → ".join(str(v) for v in values)


def partition(head, x, kind, trace=False):
    small_dummy = ListElement(0)
    large_dummy = ListElement(0)
    s = small_dummy
    g = large_dummy
    p = head
    while p is not None:
        pv = p.val
        if p.val < x:
            s.next = p
            s = p
            side = "s 側"
        else:
            g.next = p
            g = p
            side = "g 側"
        p = p.next
        if trace:
            out([pv, side,
                 "−" if s is small_dummy else s.val, "−" if g is large_dummy else g.val])
    if kind == "g.next←未定義, s.next←largeDummy.next":
        g.next = None
        s.next = large_dummy.next
    elif kind == "g.next←未定義, s.next←largeDummy":
        g.next = None
        s.next = large_dummy
    elif kind == "s.next←未定義, g.next←smallDummy.next":
        s.next = None
        g.next = small_dummy.next
    elif kind == "s.next←largeDummy.next, g←未定義":
        s.next = large_dummy.next
        g = None
    return small_dummy.next


head = build([6, 2, 8, 5, 1, 9, 3])
res = partition(head, 5, "g.next←未定義, s.next←largeDummy.next", trace=True)
assert to_list(res) == [2, 1, 3, 6, 8, 5, 9]


def expected(values, x):
    return [v for v in values if v < x] + [v for v in values if v >= x]


tests = [([6, 2, 8, 5, 1, 9, 3], 5), ([1, 2, 3], 5), ([7, 8], 5), ([4, 9, 1, 7, 3], 5), ([5], 5), ([3, 7], 5)]
ok = []
choices = {
    "ア": "s.next←largeDummy.next, g←未定義",
    "イ": "g.next←未定義, s.next←largeDummy",
    "ウ": "g.next←未定義, s.next←largeDummy.next",
    "エ": "s.next←未定義, g.next←smallDummy.next",
}
for sym, kind in choices.items():
    if all(to_list(partition(build(vs), x, kind)) == expected(vs, x) for vs, x in tests):
        ok.append(sym)
assert ok == ["ウ"], ok
