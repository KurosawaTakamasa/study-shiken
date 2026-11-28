# alg-0140：Tank の pour / drain と simulate
from pseudo import Array, mod, report

class Tank:
    def __init__(self, c):
        self.capacity, self.amount = c, 0
    def pour(self, v):
        self.amount += v
        if self.amount > self.capacity:
            over = self.amount - self.capacity
            self.amount = self.capacity
            return over
        return 0
    def drain(self, v):
        self.amount -= v
        if self.amount < 0:
            self.amount = 0

def simulate(inflow, drain_on_odd=False, no_drain=False):
    a, b = Tank(10), Tank(6)
    lost = 0
    for i in range(1, inflow.length + 1):
        lost += b.pour(a.pour(inflow[i]))
        cond = (mod(i, 2) == 1) if drain_on_odd else (mod(i, 2) == 0)
        if cond and not no_drain:
            a.drain(5); b.drain(2)
    return lost

got = simulate(Array([6, 7, 3, 9, 8]))
alt1 = simulate(Array([6, 7, 3, 9, 8]), drain_on_odd=True)
alt2 = simulate(Array([6, 7, 3, 9, 8]), no_drain=True)
# 境界：空、あふれない
print("境界", simulate(Array([])), simulate(Array([1])), simulate(Array([30])))
OPTIONS = {"ア": 0, "イ": 2, "ウ": 3, "エ": 6, "オ": 16}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。奇数で排水と誤読 {alt1}、排水なし {alt2}）"
    if ok: correct.append(m)
report(correct, notes)
