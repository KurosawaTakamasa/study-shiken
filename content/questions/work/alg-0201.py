"""
alg-0201（元の値が変わったときだけ計算し直すセル）のトレース表を作るプログラム。
手続 main を動かし，set・get を呼び出すたびに，c と d の (value, dirty) と計算した回数 calcCount を
トレース表の1行として出力します。
あわせて，誤りの選択肢が次の誤解から出てくる値であること，正解の選択肢だけが正しい動きと一致することを
assert で確かめます（print はしません）。
  - get のたびに計算し直す（dirty を見ない）
  - set のたびに，印を付けたセルをすぐ計算し直す
  - 印が，直接参照しているセルにしか届かない（mark が再帰しない）
  - link で付ける印を見落とす（最初はどのセルにも印が付いていないとする）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class World:
    """大域変数 calcCount と，誤解ごとの動きの切替えをまとめたもの"""

    def __init__(self, mode):
        self.calc_count = 0
        self.mode = mode  # "ok" / "always"（get のたびに計算）/ "eager"（set ですぐ計算）/ "direct"（印が直接の参照元だけ）/ "nolink"（link で印を付けない）


class Cell:
    def __init__(self, world, v):
        self.w = world
        self.value = v
        self.dirty = False
        self.srcs = Array([])
        self.users = Array([])

    def set(self, v):
        self.value = v
        self.mark()
        if self.w.mode == "eager":
            self.recalc_users()

    def mark(self):
        for k in range(1, self.users.length + 1):
            self.users[k].dirty = True
            if self.w.mode != "direct":
                self.users[k].mark()

    def recalc_users(self):
        """誤解「set のたびにすぐ計算する」の動き：印の付いたセルを，参照元へ向かって1回ずつ計算する"""
        for k in range(1, self.users.length + 1):
            u = self.users[k]
            if u.dirty:
                u.compute()
                u.recalc_users()

    def compute(self):
        total = 0
        for k in range(1, self.srcs.length + 1):
            total = total + self.srcs[k].get()
        self.value = total
        self.dirty = False
        self.w.calc_count += 1

    def get(self):
        is_formula = self.srcs.length > 0
        if self.dirty or (self.w.mode == "always" and is_formula):
            self.compute()
        return self.value


def link(user, src):
    user.srcs.append(src)
    src.users.append(user)
    if user.w.mode != "nolink":
        user.dirty = True


def main(mode="ok", trace=False):
    w = World(mode)
    a, b, e = Cell(w, 3), Cell(w, 4), Cell(w, 10)
    c, d = Cell(w, 0), Cell(w, 0)
    link(c, a)
    link(c, b)
    link(d, c)
    link(d, e)

    def row(label):
        if trace:
            emit([label, f"({c.value}, {str(c.dirty).lower()})", f"({d.value}, {str(d.dirty).lower()})", w.calc_count])

    row("link を4回呼び出した後")
    d.get(); row("y ← d.get()")
    e.set(20); row("e.set(20)")
    d.get(); row("y ← d.get()")
    a.set(5); row("a.set(5)")
    c.get(); row("y ← c.get()")
    b.set(1); row("b.set(1)")
    d.get(); row("y ← d.get()")
    x = d.get(); row("x ← d.get()")
    return f"{w.calc_count}，{x}"


CORRECT = main(trace=True)
CHOICES = ["6，26", "4，26", "7，26", "9，26", "4，27"]  # ア〜オ
assert CORRECT == CHOICES[0]
assert main("eager") == CHOICES[2]
assert main("always") == CHOICES[3]
assert main("direct") == CHOICES[4]
assert main("nolink") == CHOICES[1]
assert len(set(CHOICES)) == 5
assert [i for i, v in enumerate(CHOICES) if v == CORRECT] == [0]
