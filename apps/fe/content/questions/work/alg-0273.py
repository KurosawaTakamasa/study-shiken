"""
alg-0273（自動販売機のクラス：投入金額とおつり。買えないときは状態を変えない）のトレース表を作るプログラム。
空欄 a に正解（(stock = 0) or (inserted < price)）を入れて手続 main と同じ操作を行い，
操作の1回ごとに，操作・戻り値・inserted・stock・sales を，トレース表の1行として出力します。
あわせて，解答群のうち正解（イ）だけが「a が仕様どおりで，b が main の出力と一致する」ことを
assert で確かめます（print はしません）。
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "(stock = 0) or (inserted < price)": lambda m: m.stock == 0 or m.inserted < m.price,
    "(stock = 0) or (inserted ≦ price)": lambda m: m.stock == 0 or m.inserted <= m.price,
    "(stock = 0) and (inserted < price)": lambda m: m.stock == 0 and m.inserted < m.price,
}


class VendingMachine:
    def __init__(self, p, s, a):
        self.price, self.stock, self.inserted, self.sales, self.a = p, s, 0, 0, a

    def insert(self, c):
        self.inserted += c

    def buy(self):
        if A[self.a](self):
            return -1
        change = self.inserted - self.price
        self.inserted = 0
        self.stock -= 1
        self.sales += self.price
        return change

    def cancel(self):
        r = self.inserted
        self.inserted = 0
        return r


def num(v):
    """負の数は，問題文と同じ全角のマイナス（−）で表す"""
    return str(v).replace("-", "−")


def main(a, trace=False):
    m = VendingMachine(150, 1, a)
    out = []
    for op, arg in [("insert", 100), ("buy", None), ("insert", 50), ("buy", None),
                    ("insert", 100), ("insert", 100), ("buy", None), ("cancel", None)]:
        if op == "insert":
            m.insert(arg)
            label, ret = f"insert({arg})", "―"
        else:
            r = getattr(m, op)()
            out.append(r)
            label, ret = f"{op}()", num(r)
        if trace:
            emit([label, ret, m.inserted, m.stock, m.sales])
    return "，".join(num(v) for v in out)


def spec_ok(a):
    """仕様（在庫が1個以上で，投入金額が価格以上のときだけ買える。買えないときは何も変えない）どおりか"""
    rnd = random.Random(273)
    for _ in range(3000):
        m = VendingMachine(rnd.choice([100, 150]), rnd.randint(0, 2), a)
        m.inserted = rnd.choice([0, 50, 100, 150, 200])
        before = (m.inserted, m.stock, m.sales)
        can = m.stock >= 1 and m.inserted >= m.price
        r = m.buy()
        if can:
            if r != before[0] - m.price or (m.inserted, m.stock, m.sales) != (0, before[1] - 1, before[2] + m.price):
                return False
        elif r != -1 or (m.inserted, m.stock, m.sales) != before:
            return False
    return True


CA = "(stock = 0) or (inserted < price)"
assert main(CA, trace=True) == "−1，0，−1，200"

CHOICES = {
    "ア": ("(stock = 0) or (inserted < price)", "−1，0，−1，0"),
    "イ": ("(stock = 0) or (inserted < price)", "−1，0，−1，200"),
    "ウ": ("(stock = 0) or (inserted ≦ price)", "−1，−1，200，0"),
    "エ": ("(stock = 0) and (inserted < price)", "−1，0，−1，200"),
}
assert [k for k, (a, b) in CHOICES.items() if spec_ok(a) and main(a) == b] == ["イ"]
# ウ：≦ にしたプログラム自身の出力（ちょうどの金額で買えない）
assert main(CHOICES["ウ"][0]) == CHOICES["ウ"][1] and not spec_ok(CHOICES["ウ"][0])
# エ：and にすると，金額が足りなくても在庫があれば買えてしまい（おつりが負になる），在庫が 0 でも金額が足りれば買えてしまう
assert main(CHOICES["エ"][0]) == "−50，−1，100，0"
