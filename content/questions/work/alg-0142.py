"""
alg-0142（承認者をたどる承認経路）のトレース表を作るプログラム。
main の繰返しの1回ごとに，i，申請元，金額，たどった承認者，承認した承認者（なければ「却下」），
処理後の b.count，c.count，d.count，e.count を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Approver:
    def __init__(self, name, limit, boss):
        self.name = name  # トレース表で区別するための名前（問題文のクラスにはない）
        self.limit = limit
        self.boss = boss
        self.absent = False
        self.count = 0


def approve(first, amount, mode="ok"):
    """
    問題文の手続 approve。たどった承認者の名前の並びと，承認した承認者（なければ None）を返す（トレース表用）。
    mode は誤りの再現用：
      "ignore_absent" … 不在を無視する
      "stop_absent"   … 不在の承認者に当たったら却下になると考える
      "lt"            … amount < limit のときだけ承認すると考える
    """
    path = []
    p = first
    while p is not None:
        path.append(p.name)
        if mode == "stop_absent" and p.absent:
            return path, None
        can = amount < p.limit if mode == "lt" else amount <= p.limit
        absent = False if mode == "ignore_absent" else p.absent
        if not absent and can:
            p.count += 1
            return path, p
        p = p.boss
    return path, None


def main(trace=False, mode="ok"):
    d = Approver("d", 100, None)
    c = Approver("c", 30, d)
    b = Approver("b", 10, c)
    e = Approver("e", 50, d)
    frm = Array([b, b, e, b, b, b, e])
    amt = Array([10, 25, 40, 60, 25, 120, 70])
    for i in range(1, frm.length + 1):
        if i == 5:
            c.absent = True
        path, who = approve(frm[i], amt[i], mode)
        if trace:
            out([i, frm[i].name, amt[i], "→".join(path), who.name if who else "却下", b.count, c.count, d.count, e.count])
    return (b.count, c.count, d.count, e.count)


result = main(trace=True)
assert result == (1, 1, 3, 1)
assert main(mode="ignore_absent") == (1, 2, 2, 1)
assert main(mode="stop_absent") == (1, 1, 2, 1)
assert main(mode="lt") == (0, 2, 3, 1)
choices = {"ア": (0, 2, 3, 1), "イ": (1, 1, 2, 1), "ウ": (1, 1, 3, 1), "エ": (1, 1, 4, 1), "オ": (1, 2, 2, 1)}
assert [k for k, v in choices.items() if v == result] == ["ウ"]
