# alg-0241：クラス Stats をそのまま書き写して main を実行し，出力を各選択肢と比べる。
from pseudo import Array, div, report


class Stats:
    def __init__(self):
        self.count = 0
        self.sum = 0
        self.max = 0

    def add(self, v):
        self.count += 1
        self.sum += v
        if v > self.max:
            self.max = v

    def average(self):
        return div(self.sum, self.count)

    def reset(self):          # max は残す仕様
        self.count = 0
        self.sum = 0


def main():
    s = Stats()
    for v in (62, 75, 58):
        s.add(v)
    s.reset()
    for v in (70, 66, 72):
        s.add(v)
    return (s.average(), s.max)


# 境界：reset 直後に1件だけ
s = Stats(); s.add(10); s.reset(); s.add(4)
assert (s.average(), s.max) == (4, 10)

got = main()
OPTIONS = {"ア": (69, 75), "イ": (69, 72), "ウ": (67, 75), "エ": (34, 75)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"期待 {exp}，実行結果 {got}" + ("" if ok else "（不一致）")
    if ok:
        correct.append(mark)
notes["イ"] += "：max を reset で 0 に戻したと誤解した値"
notes["ウ"] += "：reset 前を含めた平均(403/6=67)"
notes["エ"] += "：count を reset せず 6 で割った値(208/6=34)"
report(correct, notes)
