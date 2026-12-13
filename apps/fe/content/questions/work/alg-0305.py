"""
alg-0305（有効期限と残りの回数をもつ回数券のクラス）のトレース表を作るプログラム。
手続 main の操作を1つ行うたびに，remain・expire・count の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解（エ）だけが問題文どおりのクラスの動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Coupon:
    """boundary：期限の日（day が expire と等しい日）を期限切れと誤解したとき
    no_extend：add で期限が延びることを見落としたとき
    dec_anyway：期限切れで使えないときも remain だけは減ると誤解したとき
    no_expire：use が期限を調べないと誤解したとき"""

    def __init__(self, r, e, boundary=False, no_extend=False, dec_anyway=False, no_expire=False):
        self.remain = r
        self.expire = e
        self.count = 0
        self.boundary = boundary
        self.no_extend = no_extend
        self.dec_anyway = dec_anyway
        self.no_expire = no_expire

    def in_time(self, day):
        if self.no_expire:
            return True
        if self.boundary:
            return day < self.expire
        return day <= self.expire

    def use(self, day, n):
        if self.in_time(day) and n <= self.remain:
            self.remain = self.remain - n
            self.count = self.count + 1
        elif self.dec_anyway and n <= self.remain:
            self.remain = self.remain - n

    def add(self, day, n):
        expired = (day >= self.expire) if self.boundary else (day > self.expire)
        if expired:
            self.remain = 0
        self.remain = self.remain + n
        if not self.no_extend:
            self.expire = day + 30


def main(trace=False, **kw):
    c = Coupon(10, 20, **kw)
    if trace:
        emit(["c ← Coupon(10, 20)", c.remain, c.expire, c.count])
    ops = [("use", 5, 3), ("use", 12, 8), ("add", 20, 4), ("use", 50, 6), ("use", 51, 2)]
    for name, day, n in ops:
        getattr(c, name)(day, n)
        if trace:
            emit([f"c.{name}({day}, {n})", c.remain, c.expire, c.count])
    return f"{c.count}，{c.remain}"


CORRECT = main(trace=True)
assert CORRECT == "2，5"

CHOICES = {"ア": "1，4", "イ": "1，11", "ウ": "2，3", "エ": "2，5", "オ": "3，3"}
assert main(boundary=True) == CHOICES["ア"]
assert main(no_extend=True) == CHOICES["イ"]
assert main(dec_anyway=True) == CHOICES["ウ"]
assert main(no_expire=True) == CHOICES["オ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["エ"]
assert len(set(CHOICES.values())) == len(CHOICES)
