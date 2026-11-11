"""
alg-0140（あふれた水を次の水槽へ流すクラス Tank）のトレース表を作るプログラム。
simulate({6, 7, 3, 9, 8}) を動かし，繰返しの1回ごとに i，a.pour の戻り値，b.pour の戻り値，lost，
排水の有無，処理後の a.amount と b.amount を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Tank:
    def __init__(self, c):
        self.capacity = c
        self.amount = 0

    def pour(self, v):
        """amount に v を加え，capacity を超えた分を返す（超えた分は捨てて amount を capacity にする）"""
        self.amount += v
        if self.amount > self.capacity:
            over = self.amount - self.capacity
            self.amount = self.capacity
            return over
        return 0

    def drain(self, v):
        """amount から v を引く。amount が v より小さいときは 0 にする"""
        self.amount -= v
        if self.amount < 0:
            self.amount = 0


def simulate(inflow, trace=False, drain_if=None, count_a=False, last=None):
    """
    drain_if：排水する条件（誤りの再現用に変えられる。省略すると問題文どおり i mod 2 = 0）
    count_a：a からあふれた量も lost に足すと読み違えた場合
    last：繰返しの最後の i（誤りの再現用。省略すると要素数）
    """
    if drain_if is None:
        drain_if = lambda i: mod(i, 2) == 0  # noqa: E731
    a = Tank(10)
    b = Tank(6)
    lost = 0
    for i in range(1, (last or inflow.length) + 1):
        oa = a.pour(inflow[i])
        ob = b.pour(oa)
        lost += ob + (oa if count_a else 0)
        drained = drain_if(i)
        if drained:
            a.drain(5)
            b.drain(2)
        if trace:
            out([i, inflow[i], oa, ob, lost, "する" if drained else "しない", a.amount, b.amount])
    return lost


data = Array([6, 7, 3, 9, 8])
result = simulate(data, trace=True)
assert result == 3
# 誤りの選択肢が，よくある読み違えから出る値であることを確かめる
assert simulate(data, drain_if=lambda i: True) == 0          # 毎回排水すると読んだ
assert simulate(data, last=4) == 2                           # 最後の1回を数え忘れた
assert simulate(data, drain_if=lambda i: mod(i, 2) == 1) == 6  # 奇数回目に排水すると読んだ
assert simulate(data, count_a=True) == 16                    # a からあふれた量も足した
choices = {"ア": 0, "イ": 2, "ウ": 3, "エ": 6, "オ": 16}
assert [k for k, v in choices.items() if v == result] == ["ウ"]
