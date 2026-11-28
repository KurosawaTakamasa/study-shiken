"""
alg-0113（双方向リストによる最近使われていないものからの追い出し）のトレース表を作るプログラム。
CAP ＝ 3 で access(4)，access(7)，access(4)，access(2)，access(9)，access(4)，access(7)，access(9) の順に呼び出し，
呼出しの1回ごとに，引数・戻り値・追い出した値・処理後の head から tail までの並び・count を出力する。
あわせて，解答群のうち正解だけが実行結果と一致することを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Node:
    def __init__(self, x):
        self.page = x
        self.prev = None
        self.next = None


head = None
tail = None
count = 0
CAP = 3


def access(x):
    """擬似言語の access をそのまま書き直したもの。戻り値と追い出した値を返す"""
    global head, tail, count
    p = head
    while p is not None:
        if p.page == x:
            break
        p = p.next
    if p is not None:
        if p is not head:
            p.prev.next = p.next
            if p is tail:
                tail = p.prev
            else:
                p.next.prev = p.prev
            p.prev = None
            p.next = head
            head.prev = p
            head = p
        return True, None
    p = Node(x)
    p.next = head
    if head is None:
        tail = p
    else:
        head.prev = p
    head = p
    count = count + 1
    evicted = None
    if count > CAP:
        evicted = tail.page
        tail = tail.prev
        tail.next = None
        count = count - 1
    return False, evicted


def forward():
    res, p = [], head
    while p is not None:
        res.append(p.page)
        p = p.next
    return res


def backward():
    res, p = [], tail
    while p is not None:
        res.append(p.page)
        p = p.prev
    return res


def show(values):
    """リストの値の並びを「1 → 2 → 3」の形の文字列にする"""
    return " → ".join(str(v) for v in values)


misses = 0
for x in [4, 7, 4, 2, 9, 4, 7, 9]:
    r, ev = access(x)
    if not r:
        misses += 1
    # 双方向のつながりが壊れていないこと（head からと tail からで逆順になる）
    assert forward() == list(reversed(backward()))
    out([x, "true" if r else "false", "−" if ev is None else ev, show(forward()), count])

result = (misses, show(forward()))
choices = {"オ": (5, "9 → 7 → 4"), "イ": (6, "7 → 4 → 9"), "ウ": (5, "4 → 7 → 9"), "ア": (3, "9 → 7 → 4"), "エ": (6, "9 → 7 → 4")}
assert [s for s, c in choices.items() if c == result] == ["オ"], result
