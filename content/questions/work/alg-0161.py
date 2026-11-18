"""
alg-0161（会員ランクで割引率が変わるクラスと，インスタンスの共有）のトレース表を作るプログラム。
関数 familyPay を動かし，buy の呼出し1回ごとに，呼び出した変数・割引に使ったランク・支払額・total・呼出し後のランク・sum を，
トレース表の1行として出力します。
あわせて，解答群のうち正解だけが「b が a と同じインスタンスを参照する」「割引は購入前のランクで行う」という
問題文の決まりに合うことを assert で確かめます（print はしません）。
"""
import json

RATE = {1: 0, 2: 5, 3: 10}  # ランク → 割引率（%）


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Member:
    def __init__(self):
        self.total = 0
        self.rank = 1

    def buy(self, price, rank_after=False):
        """rank_after が True のときは，誤った読み方（購入額を加えた後のランクで割り引く）"""
        if rank_after:
            t = self.total + price
            r = 3 if t >= 10000 else 2 if t >= 5000 else self.rank
        else:
            r = self.rank
        paid = price - price * RATE[r] // 100
        self.total += paid
        if self.total >= 10000:
            self.rank = 3
        elif self.total >= 5000:
            self.rank = 2
        return paid, r


def family_pay(share=True, rank_after=False, trace=False):
    a = Member()
    b = a if share else Member()  # share が False は「b ← a で別のインスタンスができる」という誤り
    c = Member()
    total = 0
    for name, m, price in (("a", a, 4000), ("b", b, 3000), ("c", c, 3000), ("b", b, 4000), ("c", c, 4000)):
        paid, used = m.buy(price, rank_after)
        total += paid
        if trace:
            emit([f"{name}.buy({price})", used, paid, m.total, m.rank, total])
    return total


assert family_pay(trace=True) == 17800

CHOICES = {"ア": 17250, "イ": 17600, "ウ": 17800, "エ": 18000}
VARIANTS = {
    (True, False): "正しい読み方",
    (False, False): "b を別のインスタンスと考える",
    (True, True): "購入後のランクで割り引く",
    (False, True): "両方の誤り",
}
results = {k: family_pay(*k) for k in VARIANTS}
assert [c for c, v in CHOICES.items() if v == results[(True, False)]] == ["ウ"]
# 誤りの選択肢は，それぞれ別の誤った読み方の結果になっている
assert sorted(results.values()) == sorted(CHOICES.values())
