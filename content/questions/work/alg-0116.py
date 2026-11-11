"""
alg-0116（桁のリストで表した大きな整数の加算）のトレース表を作るプログラム。
987 を表すリスト 9 → 8 → 7 と，45 を表すリスト 4 → 5 に対して addNum を動かし，
addNum の while の繰返しの1回ごとに，足した p の桁・q の桁・s・作った要素の値・carry・その時点の r のリストを出力する。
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


def build(digits):
    head = None
    for v in reversed(digits):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_list(head, limit=50):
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


def reverse(head):
    r = None
    p = head
    while p is not None:
        nx = p.next
        p.next = r
        r = p
        p = nx
    return r


def add_num(x, y, a_kind, b_kind, trace=False):
    p = reverse(x)
    q = reverse(y)
    r = None
    carry = 0

    def cond():
        if a_kind == "or+carry":
            return p is not None or q is not None or carry > 0
        if a_kind == "or":
            return p is not None or q is not None
        return p is not None and q is not None

    while cond():
        s = carry
        dp = dq = "−"
        if p is not None:
            s = s + p.val
            dp = p.val
            p = p.next
        if q is not None:
            s = s + q.val
            dq = q.val
            q = q.next
        e = ListElement(mod(s, 10))
        e.next = {"r": r, "undef": None, "e": e}[b_kind]
        r = e
        carry = div(s, 10)
        if trace:
            out([dp, dq, s, e.val, carry, show(to_list(r))])
    return r


res = add_num(build([9, 8, 7]), build([4, 5]), "or+carry", "r", trace=True)
assert to_list(res) == [1, 0, 3, 2]


def digits(n):
    return [int(c) for c in str(n)]


tests = [(987, 45), (5, 5), (12, 3456), (999, 1), (0, 0), (305, 795)]
choices = {"ウ": ("or+carry", "r"), "イ": ("or", "r"), "ア": ("and", "r"), "オ": ("or+carry", "undef"), "エ": ("or+carry", "e")}
ok = []
for sym, (a, b) in choices.items():
    if all(to_list(add_num(build(digits(m)), build(digits(n)), a, b)) == digits(m + n) for m, n in tests):
        ok.append(sym)
assert ok == ["ウ"], ok
