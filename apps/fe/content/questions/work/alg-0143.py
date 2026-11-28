"""
alg-0143（値が変わったときだけ登録先へ知らせるセンサ）のトレース表を作るプログラム。
update を呼ぶたびに，i，センサ，値 v，知らせたかどうか，知らせた先，処理後の a1.hits と a2.hits を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Alarm:
    def __init__(self, name, level, gt=False):
        self.name = name  # トレース表用の名前
        self.level = level
        self.hits = 0
        self.gt = gt  # 誤りの再現用：v > level のときだけ数えると考える

    def receive(self, v):
        if (v > self.level) if self.gt else (v >= self.level):
            self.hits += 1


class Sensor:
    def __init__(self, name, dedup=False):
        self.name = name
        self.listeners = Array([])  # 要素数 0 の配列
        self.last = 0
        self.dedup = dedup  # 誤りの再現用：同じ Alarm を2回登録しても1回だけ知らせると考える

    def add(self, a):
        if self.dedup and any(x is a for x in self.listeners):
            return
        self.listeners.append(a)


def update(s, v, check_change=True):
    """問題文の手続 update。check_change=False は「値が変わらなくても知らせる」と読み違えた場合"""
    if v != s.last or not check_change:
        for k in range(1, s.listeners.length + 1):
            s.listeners[k].receive(v)
        s.last = v
        return True
    return False


def main(trace=False, gt=False, dedup=False, check_change=True):
    a1 = Alarm("a1", 5, gt)
    a2 = Alarm("a2", 8, gt)
    s1 = Sensor("s1", dedup)
    s2 = Sensor("s2", dedup)
    s1.add(a1)
    s1.add(a2)
    s2.add(a2)
    s2.add(a2)
    v1 = Array([3, 6, 6, 9])
    v2 = Array([8, 8, 2, 9])
    for i in range(1, 5):
        for s, v in ((s1, v1[i]), (s2, v2[i])):
            told = update(s, v, check_change)
            if trace:
                to = "，".join(x.name for x in s.listeners) if told else "−"
                out([i, s.name, v, "する" if told else "しない", to, a1.hits, a2.hits])
    return (a1.hits, a2.hits)


result = main(trace=True)
assert result == (2, 5)
assert main(dedup=True) == (2, 3)            # 2回登録しても1回と考えた
assert main(check_change=False) == (3, 7)    # 値が変わらなくても知らせると考えた
assert main(gt=True) == (2, 3)               # level と等しい値を数えなかった
assert main(dedup=True, check_change=False) == (3, 4)
choices = {"ア": (2, 3), "イ": (2, 5), "ウ": (3, 4), "エ": (3, 7)}
assert [k for k, v in choices.items() if v == result] == ["イ"]
