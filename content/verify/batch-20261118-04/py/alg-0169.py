# alg-0169：操作盤 Panel が共有する Elevator への参照と，最も近い空きエレベーターの割当て
# 空欄 a（比較の条件）を各選択肢にして main を実行し，出力が記述の b と一致するかを確かめる。
from pseudo import Array, report


class Elevator:
    def __init__(self, n, f):
        self.id = n
        self.floor = f
        self.busy = False


class Panel:
    def __init__(self, cond):
        self.es = Array([])      # 要素数0の配列
        self.cond = cond         # 空欄 a の条件（d, bestDist）→ 論理値

    def add(self, e):
        self.es.append(e)        # 参照を追加（Python のオブジェクトも参照なので共有される）

    def call(self, f):
        best = 0
        best_dist = 1000
        for k in range(1, self.es.length + 1):
            if self.es[k].busy == False:
                d = abs(self.es[k].floor - f)
                if self.cond(d, best_dist):
                    best = k
                    best_dist = d
        if best == 0:
            return 0
        self.es[best].busy = True
        self.es[best].floor = f
        return self.es[best].id


def main(cond):
    out = []
    e1, e2, e3 = Elevator(1, 1), Elevator(2, 6), Elevator(3, 10)
    p, q = Panel(cond), Panel(cond)
    p.add(e1); p.add(e2)
    q.add(e3); q.add(e2)
    out.append(p.call(4))
    out.append(q.call(8))
    out.append(q.call(3))
    e2.busy = False
    e3.busy = False
    out.append(q.call(6))
    out.append(p.call(2))
    return out


LE = lambda d, b: d <= b
LT = lambda d, b: d < b
OPTIONS = {
    "ア": (LE, [2, 2, 3, 0, 1]),
    "イ": (LE, [2, 3, 0, 2, 1]),
    "ウ": (LT, [2, 3, 0, 3, 1]),
    "エ": (LT, [2, 3, 2, 0, 1]),
    "オ": (LT, [2, 3, 2, 3, 1]),
}

# 「差が同じなら要素番号が最も小さいもの」の確認用の境界ケース：同じ距離の2台
def tie_check(cond):
    a, b = Elevator(1, 3), Elevator(2, 7)
    p = Panel(cond); p.add(a); p.add(b)
    return p.call(5)   # 差はどちらも2 → 仕様では id 1

correct, notes = [], {}
for mark, (cond, expected) in OPTIONS.items():
    try:
        got = main(cond)
        tie = tie_check(cond)
        ok = got == expected and tie == 1
        notes[mark] = f"main の出力 {got}（記述 b は {expected}）／同距離2台での選択 id={tie}（仕様は1）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
for m in notes: print(m, notes[m])
report(correct, notes)
