"""
alg-0023（整列済み単方向リストへの挿入）のトレース表を作るプログラム。
問題文に例の呼出しがないため，リスト 1 → 3 → 3 → 5 に insert(3) を行う例を使う
（同じ値の要素の「後ろ」に挿入されることが確かめられる例）。
正解イ（a：p.next.val > x，b：p.next）を入れて動かし，while の1回ごとに p が何番目の要素か，p.val，p.next.val，a の結果，処理を出力する。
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
    def __init__(self, val):
        self.val = val
        self.next = None  # None を「未定義」として扱う


list_head = None


def show():
    vals, q = [], list_head
    while q is not None:
        vals.append(str(q.val))
        q = q.next
    return " → ".join(vals)


def insert(x):
    global list_head
    e = ListElement(x)
    if list_head is None or x < list_head.val:
        e.next = list_head
        list_head = e
        return
    p = list_head
    pos = 1  # p がリストの何番目の要素を指しているか（表で見分けるため）
    while p.next is not None:
        cond = p.next.val > x  # a
        if cond:
            out([f"{pos}番目", p.val, p.next.val, "true", "繰返しを終了"])
            break
        out([f"{pos}番目", p.val, p.next.val, "false", "p ← p.next"])
        p = p.next
        pos += 1
    e.next = p.next  # b
    p.next = e
    out(["", "", "", "", "e.next ← p.next，p.next ← e（挿入後：" + show() + "）"])


# 挿入前のリスト 1 → 3 → 3 → 5 を，参照をつないで直接作る（insert を使うと，その途中も出力されてしまうため）
nodes = [ListElement(v) for v in [1, 3, 3, 5]]
for k in range(len(nodes) - 1):
    nodes[k].next = nodes[k + 1]
list_head = nodes[0]
insert(3)
assert show() == "1 → 3 → 3 → 3 → 5"
