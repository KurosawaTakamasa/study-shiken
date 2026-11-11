"""
alg-0110（配列で表したリストと空き要素の管理）のトレース表を作るプログラム。
add(5)，add(7)，add(9)，removeHead()，removeHead()，add(4)，add(6) の順に呼び出し，
呼出しの1回ごとに，呼び出した手続・head・free・nxt の内容を出力する。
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


def show(arr):
    return "{" + ", ".join("−" if x is None else str(x) for x in arr) + "}"


class Store:
    def __init__(self, a_kind, b_kind):
        self.val = Array([0, 0, 0, 0, 0])
        self.nxt = Array([2, 3, 4, 5, 0])
        self.head = 0
        self.free = 1
        self.a_kind = a_kind
        self.b_kind = b_kind

    def add(self, x):
        k = self.free
        if self.a_kind == "nxt[k]":
            self.free = self.nxt[k]
        elif self.a_kind == "head":
            self.free = self.head
        elif self.a_kind == "k+1":
            self.free = k + 1
        self.val[k] = x
        self.nxt[k] = self.head
        self.head = k

    def remove_head(self):
        k = self.head
        self.head = self.nxt[k]
        if self.b_kind == "free":
            self.nxt[k] = self.free
        elif self.b_kind == "head":
            self.nxt[k] = self.head
        elif self.b_kind == "0":
            self.nxt[k] = 0
        self.free = k
        return self.val[k]

    def values(self):
        res = []
        p = self.head
        while p != 0 and len(res) < 10:
            res.append(self.val[p])
            p = self.nxt[p]
        return res


ops = [("add", 5), ("add", 7), ("add", 9), ("removeHead", None), ("removeHead", None), ("add", 4), ("add", 6)]

s = Store("nxt[k]", "free")
for name, x in ops:
    if name == "add":
        s.add(x)
        label = "add(" + str(x) + ")"
    else:
        r = s.remove_head()
        label = "removeHead()（戻り値 " + str(r) + "）"
    out([label, s.head, s.free, show(s.nxt)])
assert s.values() == [6, 4, 5]

# 正解の組合せだけが仕様どおりか。add を5回まで（空きがなくならない範囲で）いろいろな順に呼んで確かめる
choices = {"エ": ("nxt[k]", "free"), "イ": ("nxt[k]", "head"), "ア": ("head", "free"), "ウ": ("nxt[k]", "0")}


def model_run(seq):
    lst = []
    for name, x in seq:
        if name == "add":
            lst.insert(0, x)
        else:
            lst.pop(0)
    return lst


import itertools  # noqa: E402

seqs = []
for pattern in itertools.product(["a", "r"], repeat=8):
    n, okp = 0, True
    for c in pattern:
        n += 1 if c == "a" else -1
        if n < 0 or n > 5:
            okp = False
    if okp:
        seqs.append([("add", 10 + i) if c == "a" else ("removeHead", None) for i, c in enumerate(pattern)])

ok = []
for sym, (a, b) in choices.items():
    good = True
    for seq in seqs:
        st = Store(a, b)
        try:
            for name, x in seq:
                if name == "add":
                    st.add(x)
                else:
                    st.remove_head()
            if st.values() != model_run(seq):
                good = False
        except Exception:
            good = False
    if good:
        ok.append(sym)
assert ok == ["エ"], ok
