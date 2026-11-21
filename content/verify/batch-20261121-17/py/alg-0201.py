# alg-0201：Cell クラス（遅延再計算）を Python で再現し、main を実行して calcCount と x を求める
from pseudo import Array, report

state = {"calcCount": 0}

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
        total = 0
        for k in range(1, self.srcs.length + 1):
            total += self.srcs[k].get()
        self.value = total
        self.dirty = False
        state["calcCount"] += 1

def link(u, s):
    u.srcs.append(s)
    s.users.append(u)
    u.dirty = True

def main():
    state["calcCount"] = 0
    a, b, e, c, d = Cell(3), Cell(4), Cell(10), Cell(0), Cell(0)
    link(c, a); link(c, b); link(d, c); link(d, e)
    trace = []
    y = d.get(); trace.append(("d", y, state["calcCount"]))   # c,d 計算 → 2
    e.set(20)
    y = d.get(); trace.append(("d", y, state["calcCount"]))   # d のみ → 3
    a.set(5)
    y = c.get(); trace.append(("c", y, state["calcCount"]))   # c → 4（d は dirty のまま）
    b.set(1)
    y = d.get(); trace.append(("d", y, state["calcCount"]))   # c,d → 6
    x = d.get(); trace.append(("d", x, state["calcCount"]))   # 再計算なし
    return state["calcCount"], x, trace

cc, x, trace = main()
print("trace", trace)
OPTIONS = {"ア": (4, 26), "イ": (4, 27), "ウ": (6, 26), "エ": (7, 26), "オ": (9, 26)}
correct, notes = [], {}
for mark, (oc, ox) in OPTIONS.items():
    ok = (oc, ox) == (cc, x)
    notes[mark] = f"選択肢 calcCount={oc}, x={ox}／実行結果 calcCount={cc}, x={x}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
