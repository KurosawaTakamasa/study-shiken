"""
alg-0169（二つの呼出し盤が同じエレベーターを参照する：最も近い空きエレベーターの割当て）のトレース表を作るプログラム。
空欄 a に正解（d < bestDist）を入れて手続 main を動かし，call を呼び出すたびに，
呼び出した盤・階・各エレベーターの (階, 使用中か)・戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，参照を共有する正しい動きと一致することを assert で確かめます（print はしません）。
"""
import copy
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Elevator:
    def __init__(self, ident, f):
        self.id = ident
        self.floor = f
        self.busy = False


class Panel:
    def __init__(self, cond, share=True):
        self.es = []
        self.cond = cond
        self.share = share  # False は「add で複製が格納される」と誤解したときの動き

    def add(self, e):
        self.es.append(e if self.share else copy.copy(e))

    def call(self, f):
        best = 0
        best_dist = 1000
        for k, e in enumerate(self.es, 1):
            if not e.busy:
                d = abs(e.floor - f)
                if self.cond(d, best_dist):
                    best = k
                    best_dist = d
        if best == 0:
            return 0
        e = self.es[best - 1]
        e.busy = True
        e.floor = f
        return e.id


COND = {
    "d < bestDist": lambda d, b: d < b,
    "d ≦ bestDist": lambda d, b: d <= b,
}


def state(*es):
    return " ".join(f"({e.floor}, {'使用中' if e.busy else '空き'})" for e in es)


def main(cond, share=True, trace=False):
    e1, e2, e3 = Elevator(1, 1), Elevator(2, 6), Elevator(3, 10)
    p, q = Panel(COND[cond], share), Panel(COND[cond], share)
    p.add(e1)
    p.add(e2)
    q.add(e3)
    q.add(e2)
    out = []

    def do(name, panel, f):
        r = panel.call(f)
        out.append(r)
        if trace:
            emit([f"{name}.call({f})", r, state(e1, e2, e3)])

    do("p", p, 4)
    do("q", q, 8)
    do("q", q, 3)
    e2.busy = False
    e3.busy = False
    if trace:
        emit(["e2.busy ← false，e3.busy ← false", "−", state(e1, e2, e3)])
    do("q", q, 6)
    do("p", p, 2)
    return "，".join(str(v) for v in out)


CORRECT = main("d < bestDist", trace=True)
assert CORRECT == "2，3，0，3，1"

CHOICES = {
    "ア": ("d ≦ bestDist", "2，2，3，0，1"),
    "イ": ("d ≦ bestDist", "2，3，0，2，1"),
    "ウ": ("d < bestDist", "2，3，0，3，1"),
    "エ": ("d < bestDist", "2，3，2，0，1"),
    "オ": ("d < bestDist", "2，3，2，3，1"),
}
# 誤りの選択肢の出力が，どの誤解から来るかを確かめる
assert main("d ≦ bestDist") == CHOICES["イ"][1]
assert main("d < bestDist", share=False) == CHOICES["エ"][1]
assert main("d ≦ bestDist", share=False) == CHOICES["ア"][1]
# 空欄 a は，同じ距離のときに要素番号の小さい方を選ぶ条件でなければならない
assert [k for k, (a, b) in CHOICES.items() if a == "d < bestDist" and b == CORRECT] == ["ウ"]
