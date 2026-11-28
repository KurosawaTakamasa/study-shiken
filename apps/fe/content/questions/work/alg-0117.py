"""
alg-0117（番兵をもつ双方向循環リストによる文字の編集）のトレース表を作るプログラム。
空の状態から typeChar("A")，typeChar("B")，typeChar("C")，moveLeft()，moveLeft()，typeChar("X")，
moveRight()，backspace()，moveRight()，moveLeft()，typeChar("Y") の順に呼び出し，呼出しの1回ごとに，
呼び出した手続・処理後の文字列（カーソルの位置を | で示す）・cursor が指すセルの文字を出力する。
あわせて，解答群のすべての組合せを試し，正解の組合せだけが仕様どおりに動くことを確かめる（print はしない）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Cell:
    def __init__(self, c):
        self.ch = c
        self.prev = None
        self.next = None


class Editor:
    def __init__(self, a_kind, b_kind):
        self.sentinel = Cell("")
        self.sentinel.prev = self.sentinel
        self.sentinel.next = self.sentinel
        self.cursor = self.sentinel
        self.a_kind = a_kind
        self.b_kind = b_kind

    def type_char(self, c):
        e = Cell(c)
        e.prev = self.cursor
        e.next = self.cursor.next
        if self.a_kind == "e.next.prev←e":
            e.next.prev = e
        elif self.a_kind == "e.prev.next←e":
            e.prev.next = e
        elif self.a_kind == "e.next.prev←cursor":
            e.next.prev = self.cursor
        self.cursor.next = e
        self.cursor = e

    def move_left(self):
        if self.cursor is not self.sentinel:
            self.cursor = self.cursor.prev

    def move_right(self):
        if self.cursor.next is not self.sentinel:
            self.cursor = self.cursor.next

    def backspace(self):
        if self.cursor is not self.sentinel:
            self.cursor.prev.next = self.cursor.next
            if self.b_kind == "cursor.next.prev←cursor.prev":
                self.cursor.next.prev = self.cursor.prev
            elif self.b_kind == "cursor.next.prev←cursor":
                self.cursor.next.prev = self.cursor
            self.cursor = self.cursor.prev

    def text(self):
        """sentinel の次から next をたどって，カーソルの位置に | を入れた文字列を作る"""
        s = "|" if self.cursor is self.sentinel else ""
        p = self.sentinel.next
        n = 0
        while p is not self.sentinel and n < 50:
            s += p.ch
            if p is self.cursor:
                s += "|"
            p = p.next
            n += 1
        return s


def run(ed, op, arg=None):
    if op == "typeChar":
        ed.type_char(arg)
        return 'typeChar("' + arg + '")'
    if op == "moveLeft":
        ed.move_left()
    elif op == "moveRight":
        ed.move_right()
    else:
        ed.backspace()
    return op + "()"


ops = [("typeChar", "A"), ("typeChar", "B"), ("typeChar", "C"), ("moveLeft", None), ("moveLeft", None),
       ("typeChar", "X"), ("moveRight", None), ("backspace", None), ("moveRight", None), ("moveLeft", None),
       ("typeChar", "Y")]
ed = Editor("e.next.prev←e", "cursor.next.prev←cursor.prev")
for op, arg in ops:
    label = run(ed, op, arg)
    out([label, ed.text(), "番兵" if ed.cursor is ed.sentinel else ed.cursor.ch])
assert ed.text() == "AXY|C"


class Model:
    """仕様どおりの動き（文字の並びとカーソルの位置）を Python の list で表した手本"""

    def __init__(self):
        self.chars, self.pos = [], 0

    def apply(self, op, arg):
        if op == "typeChar":
            self.chars.insert(self.pos, arg)
            self.pos += 1
        elif op == "moveLeft":
            self.pos = max(0, self.pos - 1)
        elif op == "moveRight":
            self.pos = min(len(self.chars), self.pos + 1)
        elif self.pos > 0:
            del self.chars[self.pos - 1]
            self.pos -= 1

    def text(self):
        return "".join(self.chars[: self.pos]) + "|" + "".join(self.chars[self.pos:])


choices = {
    "エ": ("e.next.prev←e", "cursor.next.prev←cursor.prev"),
    "ア": ("e.next.prev←e", "cursor.next.prev←cursor"),
    "ウ": ("e.prev.next←e", "cursor.next.prev←cursor.prev"),
    "オ": ("e.prev.next←e", "cursor.next.prev←cursor"),
    "イ": ("e.next.prev←cursor", "cursor.next.prev←cursor.prev"),
}
all_ops = [("typeChar", "A"), ("typeChar", "B"), ("moveLeft", None), ("moveRight", None), ("backspace", None)]
ok = []
for sym, (a, b) in choices.items():
    good = True
    for seq in itertools.product(all_ops, repeat=6):
        e2, m = Editor(a, b), Model()
        for op, arg in seq:
            run(e2, op, arg)
            m.apply(op, arg)
            if e2.text() != m.text():
                good = False
                break
        if not good:
            break
    if good:
        ok.append(sym)
assert ok == ["エ"], ok
