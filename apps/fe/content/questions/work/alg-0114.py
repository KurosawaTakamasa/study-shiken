"""
alg-0114（項のリストで表した多項式の加算）のトレース表を作るプログラム。
P ＝ 3x⁴ ＋ 2x² − 5，Q ＝ −3x⁴ ＋ x³ − 6x² ＋ 4x ＋ 1 に対して addPoly を動かし，
繰返しの1回ごとに，p が指す項・q が指す項・行った処理・結果のリストに追加した項を出力する。
項は（係数, 次数）の形で表す。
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


class Term:
    def __init__(self, c, e):
        self.coef = c
        self.exp = e
        self.next = None


def build(pairs):
    head = None
    for c, e in reversed(pairs):
        t = Term(c, e)
        t.next = head
        head = t
    return head


def to_pairs(head):
    res = []
    while head is not None:
        res.append((head.coef, head.exp))
        head = head.next
    return res


def num(n):
    """負の数は問題文に合わせて「−」（全角のマイナス）で表す"""
    return "−" + str(-n) if n < 0 else str(n)


def term(t):
    return "−" if t is None else "(" + num(t.coef) + ", " + str(t.exp) + ")"


def cond_a(kind, p, q):
    return {"<": p.exp < q.exp, ">": p.exp > q.exp, "<=": p.exp <= q.exp}[kind]


def cond_b(kind, c):
    return {"!=0": c != 0, ">0": c > 0, "==0": c == 0}[kind]


def add_poly(p, q, a_kind, b_kind, trace=False):
    dummy = Term(0, 0)
    t = dummy
    while p is not None and q is not None:
        tp, tq = term(p), term(q)
        if p.exp > q.exp:
            t.next = Term(p.coef, p.exp)
            t = t.next
            p = p.next
            act, added = "p の項を写す", term(t)
        elif cond_a(a_kind, p, q):
            t.next = Term(q.coef, q.exp)
            t = t.next
            q = q.next
            act, added = "q の項を写す", term(t)
        else:
            c = p.coef + q.coef
            added = "なし（c ＝ " + num(c) + "）"
            if cond_b(b_kind, c):
                t.next = Term(c, p.exp)
                t = t.next
                added = term(t)
            p = p.next
            q = q.next
            act = "係数を足す"
        if trace:
            out([tp, tq, act, added])
    while p is not None:
        tp = term(p)
        t.next = Term(p.coef, p.exp)
        t = t.next
        p = p.next
        if trace:
            out([tp, "−", "p の残りを写す", term(t)])
    while q is not None:
        tq = term(q)
        t.next = Term(q.coef, q.exp)
        t = t.next
        q = q.next
        if trace:
            out(["−", tq, "q の残りを写す", term(t)])
    return dummy.next


P = [(3, 4), (2, 2), (-5, 0)]
Q = [(-3, 4), (1, 3), (-6, 2), (4, 1), (1, 0)]
r = add_poly(build(P), build(Q), "<", "!=0", trace=True)
assert to_pairs(r) == [(1, 3), (-4, 2), (4, 1), (-4, 0)]


def expected(a, b):
    d = {}
    for c, e in a + b:
        d[e] = d.get(e, 0) + c
    return [(d[e], e) for e in sorted(d, reverse=True) if d[e] != 0]


tests = [(P, Q), ([(1, 2)], [(2, 5), (-1, 2), (3, 0)]), ([(5, 3), (1, 1)], [(2, 2)]), ([], [(1, 1)]), ([(2, 1)], [(-2, 1)])]
choices = {"エ": ("<", "!=0"), "ア": ("<", ">0"), "オ": (">", "!=0"), "イ": ("<=", "!=0"), "ウ": ("<", "==0")}
ok = []
for sym, (a, b) in choices.items():
    if all(to_pairs(add_poly(build(x), build(y), a, b)) == expected(x, y) for x, y in tests):
        ok.append(sym)
assert ok == ["エ"], ok
