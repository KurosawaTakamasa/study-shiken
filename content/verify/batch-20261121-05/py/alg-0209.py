# alg-0209：クラス Thermostat の setTemp / change を書き直し、main を実行して出力を選択肢と比べる
from pseudo import Array, report


class Thermostat:
    def __init__(self, lo, hi, t):
        self.low, self.high, self.temp, self.rejected = lo, hi, t, 0

    def setTemp(self, t):
        if t >= self.low and t <= self.high:
            self.temp = t
            return True
        self.rejected += 1
        return False

    def change(self, d):
        return self.setTemp(self.temp + d)

    def getTemp(self):
        return self.temp

    def getRejected(self):
        return self.rejected


def main():
    th = Thermostat(1, 10, 5)
    th.setTemp(12)
    th.change(-5)
    th.change(-4)
    th.setTemp(10)
    th.change(2)
    th.change(-9)
    return (th.getTemp(), th.getRejected())


# 境界の確認：ちょうど下限・上限は受け付け、外は拒否
b = Thermostat(1, 10, 5)
assert b.setTemp(1) and b.setTemp(10) and not b.setTemp(0) and not b.setTemp(11) and b.getRejected() == 2

out = main()
OPTIONS = {"ア": (1, 3), "イ": (1, 2), "ウ": (3, 2), "エ": (7, 5), "オ": (1, 1)}
log = Array([out[0], out[1]])  # 出力の並び（配列は Array で表す）
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = (log[1], log[2]) == exp
    notes[mark] = f"出力 {out} / 選択肢 {exp}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
