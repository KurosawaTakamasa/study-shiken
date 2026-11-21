# alg-0209：クラス Thermostat の setTemp / change を書き直し、main の出力を求める
from pseudo import report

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

th = Thermostat(1, 10, 5)
th.setTemp(12)
th.change(-5)
th.change(-4)
th.setTemp(10)
th.change(2)
th.change(-9)
out = (th.temp, th.rejected)
print("出力", out)

# 境界：ちょうど下限・上限は受け付ける
b = Thermostat(1, 10, 5); b.setTemp(1); b.setTemp(10); b.change(1)
assert (b.temp, b.rejected) == (10, 1)

OPTIONS = {"ア": (1, 3), "イ": (1, 2), "ウ": (3, 2), "エ": (7, 5), "オ": (1, 1)}
correct = [k for k, v in OPTIONS.items() if v == out]
notes = {k: f"{v} は出力 {out} と{'一致' if v == out else '不一致'}" for k, v in OPTIONS.items()}
report(correct, notes)
