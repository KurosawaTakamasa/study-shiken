# alg-0117：番兵つき双方向循環リストの編集。a・b に各選択肢を入れ、例の操作列と境界の操作列を実行し、
# 文字列（next でたどる）・逆方向（prev でたどる）・カーソル位置を確かめる。
from pseudo import Array, report

class Cell:
    def __init__(self, c): self.ch, self.prev, self.next = c, None, None

class Editor:
    def __init__(self, a, b):
        self.s = Cell(None); self.s.prev = self.s; self.s.next = self.s
        self.cursor = self.s; self.a, self.b = a, b
    def typeChar(self, c):
        e = Cell(c); e.prev = self.cursor; e.next = self.cursor.next
        self.a(self, e)
        self.cursor.next = e; self.cursor = e
    def moveLeft(self):
        if self.cursor is not self.s: self.cursor = self.cursor.prev
    def moveRight(self):
        if self.cursor.next is not self.s: self.cursor = self.cursor.next
    def backspace(self):
        if self.cursor is not self.s:
            self.cursor.prev.next = self.cursor.next
            self.b(self)
            self.cursor = self.cursor.prev
    def state(self):
        f, p = [], self.s.next
        while p is not self.s:
            f.append(p.ch); p = p.next
            if len(f) > 50: raise RuntimeError("next が循環")
        r, p = [], self.s.prev
        while p is not self.s:
            r.append(p.ch); p = p.prev
            if len(r) > 50: raise RuntimeError("prev が循環")
        # カーソルの位置＝番兵から cursor までの文字数
        pos, p = 0, self.s
        while p is not self.cursor:
            p = p.next; pos += 1
            if pos > 50: raise RuntimeError("cursor に届かない")
        return "".join(f), "".join(reversed(r)), pos

def setattr_f(objf, attr, valf):
    return lambda ed, *e: setattr(objf(ed, *e), attr, valf(ed, *e))

OPTIONS = {
    "ア": (setattr_f(lambda ed, e: e.next, "prev", lambda ed, e: e), setattr_f(lambda ed: ed.cursor.next, "prev", lambda ed: ed.cursor)),
    "イ": (setattr_f(lambda ed, e: e.next, "prev", lambda ed, e: ed.cursor), setattr_f(lambda ed: ed.cursor.next, "prev", lambda ed: ed.cursor.prev)),
    "ウ": (setattr_f(lambda ed, e: e.prev, "next", lambda ed, e: e), setattr_f(lambda ed: ed.cursor.next, "prev", lambda ed: ed.cursor.prev)),
    "エ": (setattr_f(lambda ed, e: e.next, "prev", lambda ed, e: e), setattr_f(lambda ed: ed.cursor.next, "prev", lambda ed: ed.cursor.prev)),
    "オ": (setattr_f(lambda ed, e: e.prev, "next", lambda ed, e: e), setattr_f(lambda ed: ed.cursor.next, "prev", lambda ed: ed.cursor)),
}

def ref(ops):
    s, c = [], 0
    for op in ops:
        if op[0] == "typeChar": s.insert(c, op[1]); c += 1
        elif op[0] == "moveLeft": c = max(0, c - 1)
        elif op[0] == "moveRight": c = min(len(s), c + 1)
        elif op[0] == "backspace" and c > 0: del s[c - 1]; c -= 1
    return "".join(s), "".join(s), c

T = lambda ch: ("typeChar", ch); L = ("moveLeft",); R = ("moveRight",); B = ("backspace",)
EX = [T("A"), T("B"), T("C"), L, L, T("X"), R, B, R, L, T("Y")]
CASES = [EX, [B, L, R, T("A"), B, T("B"), L, T("C"), R, R], [T("A"), T("B"), B, B, B, T("C"), L, T("D"), R, B],
         [T("A"), T("B"), T("C"), L, B, B, T("Z"), R, R, B]]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        got = []
        for ops in CASES:
            ed = Editor(a, b)
            for op in ops: getattr(ed, op[0])(*op[1:])
            got.append(ed.state())
        e = [ref(o) for o in CASES]
        ok = got == e and got[0] == ("AXYC", "AXYC", 3)
        notes[m] = f"結果 {got}（期待 {e}）"
    except Exception as ex:
        ok, notes[m] = False, f"実行時エラー：{ex}"
    if ok: correct.append(m)
report(correct, notes)
