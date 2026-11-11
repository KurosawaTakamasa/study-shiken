# alg-0145：浅いコピーと深いコピー
from pseudo import Array, report

class Box:
    def __init__(self, x): self.v = x
class Pack:
    def __init__(self, n):
        self.items = Array([Box(0) for _ in range(n)])
    def copyShallow(self):
        q = Pack(0); q.items = Array([self.items[i] for i in range(1, self.items.length + 1)]); return q
    def copyDeep(self):
        q = Pack(0); q.items = Array([Box(self.items[i].v) for i in range(1, self.items.length + 1)]); return q

def main(shallow_is_deep=False):
    p = Pack(3)
    for i in range(1, 4):
        p.items[i].v = i * 10
    q = p.copyDeep() if shallow_is_deep else p.copyShallow()
    r = p.copyDeep()
    q.items[1].v = 5
    r.items[2].v = r.items[1].v + 1
    q.items[3] = r.items[2]
    q.items[3].v = q.items[3].v + p.items[3].v
    return [p.items[1].v, p.items[2].v, p.items[3].v, r.items[2].v]

got = main(); alt = main(shallow_is_deep=True)
OPTIONS = {"ア": [10, 20, 30, 41], "イ": [5, 20, 30, 41], "ウ": [5, 20, 22, 22], "エ": [5, 36, 30, 36], "オ": [5, 20, 22, 11]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。浅いコピーも深いコピーと誤読すると {alt}）"
    if ok: correct.append(m)
report(correct, notes)
