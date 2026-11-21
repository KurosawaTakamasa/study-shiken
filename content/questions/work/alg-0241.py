"""
alg-0241（騒音の測定器：件数・合計・最大を覚えるクラスと，途中での初期化）のトレース表を作るプログラム。
手続 main の操作を1つ行うたびに，count，sum，max の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ア）だけが，問題文どおりの reset（max は残す）の動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Stats:
    """reset_max：reset で max も 0 に戻すと誤解したとき
    keep_sum：reset で sum を戻し忘れたと誤解したとき（reset の前の値を平均に含める）
    keep_count：reset で count を戻し忘れたと誤解したとき（件数の数え違い）"""

    def __init__(self, reset_max=False, keep_sum=False, keep_count=False):
        self.count = 0
        self.sum = 0
        self.max = 0
        self.reset_max = reset_max
        self.keep_sum = keep_sum
        self.keep_count = keep_count

    def add(self, v):
        self.count += 1
        self.sum += v
        if v > self.max:
            self.max = v

    def average(self):
        return div(self.sum, self.count)

    def reset(self):
        if not self.keep_count:
            self.count = 0
        if not self.keep_sum:
            self.sum = 0
        if self.reset_max:
            self.max = 0


def main(trace=False, **kw):
    s = Stats(**kw)
    ops = [("add", 62), ("add", 75), ("add", 58), ("reset", None),
           ("add", 70), ("add", 66), ("add", 72)]
    for name, v in ops:
        if name == "add":
            s.add(v)
            label = f"s.add({v})"
        else:
            s.reset()
            label = "s.reset()"
        if trace:
            emit([label, s.count, s.sum, s.max])
    return f"{s.average()}，{s.max}"


CORRECT = main(trace=True)
assert CORRECT == "69，75"

CHOICES = {"ア": "69，75", "イ": "69，72", "ウ": "67，75", "エ": "34，75"}
assert main(reset_max=True) == CHOICES["イ"]
assert main(keep_sum=True, keep_count=True) == CHOICES["ウ"]
assert main(keep_count=True) == CHOICES["エ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
assert len(set(CHOICES.values())) == len(CHOICES)
