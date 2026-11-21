"""
alg-0233（複数の振替をまとめて行い，途中で失敗したらそれまでの分を逆順に取り消す）のトレース表を作るプログラム。
空欄 a，b に正解（k を doneの要素数 から 1 まで 1 ずつ減らす，done[k].dst, done[k].src）を入れて手続 main を動かし，
関数 move を呼び出すたびに，どの batch の呼出しか・振替の向きと金額・成否・x，y，z の残高を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きと一致すること，誤りの選択肢の残高がどの誤解から来るかを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Account:
    def __init__(self, name, b):
        self.name = name
        self.balance = b

    def withdraw(self, m):
        if self.balance >= m:
            self.balance -= m
            return True
        return False

    def deposit(self, m):
        self.balance += m


class Transfer:
    def __init__(self, s, d, m):
        self.src = s
        self.dst = d
        self.amt = m


class Runner:
    """
    a：取消しの繰返しの向き（"rev" は doneの要素数 から 1 まで，"fwd" は 1 から doneの要素数 まで，
       "rev_i" は i から 1 まで＝失敗した振替の番号から始める）
    b：取消しの move の引数（"dst_src" は done[k].dst, done[k].src，"src_dst" は done[k].src, done[k].dst）
    mode：誤解の再現（"normal"，"no_undo"＝取り消さない，"undo_failed"＝失敗した振替そのものも先に取り消す）
    """

    def __init__(self, a, b, mode="normal", trace=False):
        self.a, self.b, self.mode, self.trace = a, b, mode, trace
        self.label = ""
        self.accounts = ()

    def move(self, f, t, m):
        ok = f.withdraw(m)
        if ok:
            t.deposit(m)
        if self.trace:
            emit([self.label, f"{f.name} → {t.name}，{m}", "成功" if ok else "失敗"]
                 + [acc.balance for acc in self.accounts])
        return ok

    def undo_one(self, tr):
        if self.b == "dst_src":
            self.move(tr.dst, tr.src, tr.amt)
        else:
            self.move(tr.src, tr.dst, tr.amt)

    def batch(self, ts, label):
        self.label = label
        done = Array([])
        for i in range(1, ts.length + 1):
            if self.move(ts[i].src, ts[i].dst, ts[i].amt):
                done.append(ts[i])
            else:
                self.label = label + "（取消し）"
                if self.mode == "no_undo":
                    return False
                if self.mode == "undo_failed":
                    self.undo_one(ts[i])
                if self.a == "rev":
                    ks = range(done.length, 0, -1)
                elif self.a == "fwd":
                    ks = range(1, done.length + 1)
                else:  # rev_i
                    ks = range(i, 0, -1)
                for k in ks:
                    self.undo_one(done[k])
                return False
        return True

    def main(self):
        x, y, z = Account("x", 800), Account("y", 200), Account("z", 100)
        self.accounts = (x, y, z)
        self.batch(Array([Transfer(x, y, 300), Transfer(y, z, 400), Transfer(y, x, 150)]), "1回目")
        self.batch(Array([Transfer(y, z, 150), Transfer(x, y, 250)]), "2回目")
        return f"{x.balance}，{y.balance}，{z.balance}"


CORRECT = Runner("rev", "dst_src", trace=True).main()
assert CORRECT == "550，300，250"

A_REV = "k を doneの要素数 から 1 まで 1 ずつ減らす"
A_FWD = "k を 1 から doneの要素数 まで 1 ずつ増やす"
B_OK = "done[k].dst, done[k].src"
B_NG = "done[k].src, done[k].dst"
CHOICES = {
    "ア": (A_REV, B_OK, "550，300，250"),
    "イ": (A_REV, B_OK, "400，450，250"),
    "ウ": (A_REV, B_OK, "500，100，500"),
    "エ": (A_FWD, B_OK, "250，600，250"),
    "オ": (A_REV, B_NG, "200，100，800"),
}
# 誤りの選択肢の残高が，どの誤解から来るかを確かめる
assert Runner("rev", "dst_src", mode="undo_failed").main() == CHOICES["イ"][2]
assert Runner("rev", "dst_src", mode="no_undo").main() == CHOICES["ウ"][2]
assert Runner("fwd", "dst_src").main() == CHOICES["エ"][2]
assert Runner("rev", "src_dst").main() == CHOICES["オ"][2]
# 失敗した振替の番号 i から取り消し始めると，done[i] が範囲の外になる
try:
    Runner("rev_i", "dst_src").main()
    raise AssertionError("範囲の外にならなかった")
except PseudoIndexError:
    pass
# 空欄の正しい組合せと正しい残高をもつ選択肢は「ア」だけ
assert [k for k, v in CHOICES.items() if v == (A_REV, B_OK, CORRECT)] == ["ア"]
