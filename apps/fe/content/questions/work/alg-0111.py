"""
alg-0111（隣り合う要素の差が大きい箇所への要素の補充）のトレース表を作るプログラム。
リスト 10 → 13 → 30 に対して fill(5) を動かし，while の繰返しの1回ごとに，
p.val・p.next.val・差・行った処理・処理後のリストを出力する。
あわせて，解答群の選択肢のうち正解だけが実行結果と一致することを確かめる（print はしない）。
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


def to_list(head):
    res = []
    while head is not None:
        res.append(head.val)
        head = head.next
    return res


def show(values):
    """リストの値の並びを「1 → 2 → 3」の形の文字列にする"""
    return " → ".join(str(v) for v in values)


def fill(head, d, trace=False):
    p = head
    count = 0
    while p.next is not None:
        count += 1
        a, b = p.val, p.next.val
        if p.next.val - p.val > d:
            e = ListElement(div(p.val + p.next.val, 2))
            e.next = p.next
            p.next = e
            act = str(e.val) + " を挿入"
        else:
            p = p.next
            act = "p を進める"
        if trace:
            out([count, a, b, b - a, act, show(to_list(head))])
    return count


head = build([10, 13, 30])
cnt = fill(head, 5, trace=True)
result = (show(to_list(head)), cnt)

choices = {
    "イ": ("10 → 13 → 17 → 21 → 25 → 30", 8),
    "ウ": ("10 → 13 → 17 → 21 → 25 → 30", 5),
    "ア": ("10 → 13 → 21 → 25 → 30", 4),
    "オ": ("10 → 13 → 17 → 21 → 25 → 27 → 30", 10),
    "エ": ("10 → 13 → 21 → 30", 2),
}
assert [s for s, c in choices.items() if c == result] == ["イ"], result
