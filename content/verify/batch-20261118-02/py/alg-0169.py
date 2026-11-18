# alg-0169：操作盤 Panel.call（空欄 a）と main の出力（記述 b）
from pseudo import Array, report

class Elevator:
    def __init__(self, n, f):
        self.id, self.floor, self.busy = n, f, False

class Panel:
    def __init__(self, cond):
        self.es = Array([])
        self.cond = cond            # 空欄 a の条件
    def add(self, e):
        self.es.append(e)           # 参照を追加（e2 は p と q で共有される）
    def call(self, f):
        best, best_dist = 0, 1000
        for k in range(1, self.es.length + 1):
            if self.es[k].busy is False:
                d = abs(self.es[k].floor - f)
                if self.cond(d, best_dist):
                    best, best_dist = k, d
        if best == 0:
            return 0
        self.es[best].busy = True
        self.es[best].floor = f
        return self.es[best].id

def main(cond):
    e1, e2, e3 = Elevator(1, 1), Elevator(2, 6), Elevator(3, 10)
    p, q = Panel(cond), Panel(cond)
    p.add(e1); p.add(e2); q.add(e3); q.add(e2)
    out = [p.call(4), q.call(8), q.call(3)]
    e2.busy = False; e3.busy = False
    out += [q.call(6), p.call(2)]
    return out

LT = lambda d, b: d < b
LE = lambda d, b: d <= b
OPTIONS = {
    "ア": (LT, [2, 3, 0, 3, 1]),
    "イ": (LE, [2, 3, 0, 2, 1]),
    "ウ": (LT, [2, 3, 2, 0, 1]),
    "エ": (LE, [2, 2, 3, 0, 1]),
    "オ": (LT, [2, 3, 2, 3, 1]),
}
def tie_rule_ok(cond):
    # 問題文：差が最も小さいものが複数あるときは，es の要素番号が最も小さいものを選ぶ
    p = Panel(cond)
    p.add(Elevator(7, 3)); p.add(Elevator(8, 7))   # 5階からはどちらも差2
    return p.call(5) == 7

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    got = main(cond)
    tie = tie_rule_ok(cond)
    ok = got == b and tie
    notes[mark] = (f"a の条件で実行した出力 {got}、b の記述 {b} → {'一致' if got == b else '不一致'}；"
                   f"同点のとき要素番号の小さい方を選ぶ={tie}")
    if ok:
        correct.append(mark)
# 補足：同点時は「要素番号が最も小さいもの」なので < が正しい（≦ だと後ろの要素が選ばれる）
report(correct, notes)
