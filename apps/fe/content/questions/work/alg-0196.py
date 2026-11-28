"""
alg-0196（先に仕入れた分から払い出す在庫の原価）のトレース表を作るプログラム。
空欄 a，b に正解（rest × price[head]，qty[head] ← qty[head] − rest）を入れて手続 main を動かし，
buy・ship を呼び出すたびに，戻り値・原価の合計 total・head・キューに残る仕入れ（数量@単価）を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，品物を1個ずつ先に仕入れた順に払い出す方法と
同じ結果になることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "rest × price[head]": lambda s, rest: rest * s.price[s.head],
    "qty[head] × price[head]": lambda s, rest: s.qty[s.head] * s.price[s.head],
}


def b_sub(s, rest):
    s.qty[s.head] = s.qty[s.head] - rest


def b_set(s, rest):
    s.qty[s.head] = rest


def b_pop(s, rest):
    s.head = s.head + 1


B = {
    "qty[head] ← qty[head] − rest": b_sub,
    "qty[head] ← rest": b_set,
    "head ← head + 1": b_pop,
}


class Stock:
    """大域変数 qty，price，head をまとめたもの"""

    def __init__(self, a, b):
        self.qty = Array()
        self.price = Array()
        self.head = 1
        self.a = A[a]
        self.b = B[b]

    def buy(self, n, p):
        self.qty.append(n)
        self.price.append(p)

    def ship(self, n):
        cost = 0
        rest = n
        while rest > 0:
            if self.qty[self.head] > rest:
                cost = cost + self.a(self, rest)
                self.b(self, rest)
                rest = 0
            else:
                cost = cost + self.qty[self.head] * self.price[self.head]
                rest = rest - self.qty[self.head]
                self.head = self.head + 1
        return cost

    def remain(self):
        items = [f"{self.qty[i]}@{self.price[i]}" for i in range(self.head, self.qty.length + 1)]
        return "，".join(items) if items else "なし"


# main が行う操作
OPS = [
    ("buy", 10, 50), ("buy", 5, 60), ("buy", 8, 70), ("ship", 4), ("buy", 6, 80),
    ("ship", 15), ("buy", 10, 65), ("buy", 9, 75), ("ship", 7),
]


def run(ops, a, b, trace=False):
    """ops を順に実行し，（原価の合計，先頭の仕入れの数量）を返す（main の出力）"""
    s = Stock(a, b)
    total = 0
    for op in ops:
        if op[0] == "buy":
            s.buy(op[1], op[2])
            if trace:
                emit([f"buy({op[1]}, {op[2]})", "−", total, s.head, s.remain()])
        else:
            c = s.ship(op[1])
            total = total + c
            if trace:
                emit([f"ship({op[1]})", c, total, s.head, s.remain()])
    return total, s.qty[s.head]


def simulate(ops):
    """品物を1個ずつ並べ，先に仕入れた順に1個ずつ払い出す（確かめ用の別の方法）"""
    units = []  # (単価, 何回目の仕入れか)
    total = 0
    lot = 0
    for op in ops:
        if op[0] == "buy":
            lot += 1
            units.extend([(op[2], lot)] * op[1])
        else:
            for _ in range(op[1]):
                total += units.pop(0)[0]
    first = sum(1 for u in units if u[1] == units[0][1])
    return total, first


def lifo(ops):
    """誤解：後に仕入れた分から払い出す。出力する数量は，最も先に仕入れて残っている分"""
    lots = []
    total = 0
    for op in ops:
        if op[0] == "buy":
            lots.append([op[1], op[2]])
        else:
            rest = op[1]
            while rest > 0:
                use = min(rest, lots[-1][0])
                total += use * lots[-1][1]
                lots[-1][0] -= use
                rest -= use
                if lots[-1][0] == 0:
                    lots.pop()
    return total, lots[0][0]


def fmt(result):
    return f"{result[0]}，{result[1]}"


OK_A, OK_B = "rest × price[head]", "qty[head] ← qty[head] − rest"
CORRECT = run(OPS, OK_A, OK_B, trace=True)
assert CORRECT == simulate(OPS) == (1600, 3), CORRECT

CHOICES = {
    "ア": ("qty[head] × price[head]", "qty[head] ← qty[head] − rest", "2420，3"),
    "イ": ("rest × price[head]", "head ← head + 1", "1675，9"),
    "ウ": ("rest × price[head]", "qty[head] ← rest", "1620，1"),
    "エ": ("rest × price[head]", "qty[head] ← qty[head] − rest", "1600，3"),
    "オ": ("rest × price[head]", "qty[head] ← qty[head] − rest", "1600，6"),
    "カ": ("rest × price[head]", "qty[head] ← qty[head] − rest", "1865，10"),
}
# 「カ」の c は，後に仕入れた分から払い出すと考えたときの値
assert fmt(lifo(OPS)) == CHOICES["カ"][2], lifo(OPS)
# 「オ」の c は，最後の ship(7) で一部だけ使った 80 円の仕入れ（6冊）の数量を，減らさずに答えたときの値
# 「ア」〜「ウ」の c は，その a，b を入れたプログラムの実際の出力（a，b が仕様に合わないので誤り）
for k in ["ア", "イ", "ウ"]:
    a, b, c = CHOICES[k]
    assert fmt(run(OPS, a, b)) == c, (k, run(OPS, a, b))
assert len(set(CHOICES.values())) == 6


def random_ops(rng):
    """在庫が残る範囲で，仕入れと出庫を無作為に並べる（最後に在庫が1個以上残るようにする）"""
    ops, stock = [], 0
    for _ in range(rng.randint(2, 9)):
        if stock <= 1 or rng.random() < 0.5:
            n = rng.randint(1, 9)
            ops.append(("buy", n, rng.randint(1, 9) * 10))
            stock += n
        else:
            n = rng.randint(1, stock - 1)
            ops.append(("ship", n))
            stock -= n
    return ops


RNG = random.Random(196)
CASES = [OPS] + [random_ops(RNG) for _ in range(3000)]


def safe(ops, a, b):
    try:
        return run(ops, a, b)
    except PseudoIndexError:
        return "エラー"


def ok(a, b, c):
    """a，b を入れた ship が全ての場合に正しく，かつ c が main の正しい出力であること"""
    return all(safe(ops, a, b) == simulate(ops) for ops in CASES) and c == fmt(simulate(OPS))


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
