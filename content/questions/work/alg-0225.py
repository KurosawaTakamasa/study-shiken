"""
alg-0225（別のインスタンスの残高を自分に移すメソッド：ポイントカードの統合）のトレース表を作るプログラム。
手続 main を動かし，文を1つ実行するたびに，p，q，r，s が指すインスタンスの balance を，
トレース表の1行として出力します。
あわせて，解答群のうち正解だけが正しい動きの結果と一致し，誤りの選択肢が，
よくある誤解（移した元の残高が残る，同じインスタンスどうしで2倍になる，代入で写しができる，
同じインスタンスどうしでは何も起きない）から来ることを assert で確かめます（print はしません）。
"""
import copy
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Card:
    def __init__(self, b, mode):
        self.balance = b
        self.mode = mode

    def absorb(self, other):
        """
        mode="ok"      … プログラムどおり（balance に other.balance を加え，other.balance を 0 にする）
        mode="keep"    … 移した元の残高が残ると誤解したとき
        mode="double"  … 同じインスタンスどうしで残高が2倍になる（0 にする文を無視する）と誤解したとき
        mode="noop"    … 同じインスタンスどうしでは何も起きないと誤解したとき
        """
        if self is other and self.mode == "double":
            self.balance = self.balance * 2
            return
        if self is other and self.mode == "noop":
            return
        self.balance = self.balance + other.balance
        if self.mode != "keep":
            other.balance = 0


def main(mode="ok", copy_assign=False, trace=False):
    p = Card(300, mode)
    q = Card(500, mode)
    r = Card(200, mode)
    s = copy.copy(r) if copy_assign else r  # copy_assign=True は「s ← r で写しができる」と誤解したとき

    def show(stmt):
        if trace:
            emit([stmt, p.balance, q.balance, r.balance, s.balance])

    show("s ← r まで")
    p.absorb(q)
    show("p.absorb(q)")
    r.absorb(s)
    show("r.absorb(s)")
    s.absorb(p)
    show("s.absorb(p)")
    return f"{p.balance}，{q.balance}，{r.balance}，{s.balance}"


CORRECT = main(trace=True)
assert CORRECT == "0，0，800，800"

CHOICES = {
    "ア": "0，0，800，800",
    "イ": "0，0，1000，1000",
    "ウ": "0，0，1200，1200",
    "エ": "0，0，400，800",
    "オ": "800，500，1200，1200",
}
assert main("noop") == CHOICES["イ"]
assert main("double") == CHOICES["ウ"]
assert main(copy_assign=True) == CHOICES["エ"]
assert main("keep") == CHOICES["オ"]
assert len(set(CHOICES.values())) == len(CHOICES)
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
