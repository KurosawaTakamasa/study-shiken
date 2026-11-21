# alg-0201：古くなった印を参照元へ伝えるセル。calcCount と x を求める。
from pseudo import Array, report

calc_count = 0

class Cell:
    def __init__(self, v):
        self.value = v
        self.dirty = False
        self.srcs = Array([])
        self.users = Array([])
    def set(self, v):
        self.value = v
        self.mark()
    def mark(self):
        for k in range(1, self.users.length + 1):
            self.users[k].dirty = True
            self.users[k].mark()
    def get(self):
        if self.dirty:
            self.compute()
        return self.value
    def compute(self):
        global calc_count
        total = 0
        for k in range(1, self.srcs.length + 1):
            total += self.srcs[k].get()
        self.value = total
        self.dirty = False
        calc_count += 1

def link(u, s):
    u.srcs.append(s)
    s.users.append(u)
    u.dirty = True

def main():
    a, b, e, c, d = Cell(3), Cell(4), Cell(10), Cell(0), Cell(0)
    link(c, a); link(c, b); link(d, c); link(d, e)
    log = []
    y = d.get(); log.append(("d", y, calc_count))
    e.set(20)
    y = d.get(); log.append(("d", y, calc_count))
    a.set(5)
    y = c.get(); log.append(("c", y, calc_count))
    b.set(1)
    y = d.get(); log.append(("d", y, calc_count))
    x = d.get(); log.append(("d", x, calc_count))
    return x, log

x, log = main()
print("calcCount", calc_count, "x", x, log)
OPTIONS = {"ア": (6, 26), "イ": (4, 26), "ウ": (7, 26), "エ": (9, 26), "オ": (4, 27)}
correct, notes = [], {}
for mk, (cc, xv) in OPTIONS.items():
    ok = (cc, xv) == (calc_count, x)
    notes[mk] = f"選択肢 ({cc},{xv}) / 実行結果 calcCount={calc_count}, x={x}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mk)
report(correct, notes)
