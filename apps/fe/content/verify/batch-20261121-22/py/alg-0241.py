# alg-0241：クラス Stats を書き直し、main の出力を求めて各選択肢と比べる
from pseudo import div, report

class Stats:
    def __init__(self):
        self.count = 0; self.sum = 0; self.max = 0
    def add(self, v):
        self.count += 1; self.sum += v
        if v > self.max:
            self.max = v
    def average(self):
        return div(self.sum, self.count)
    def reset(self):          # max は残す仕様
        self.count = 0; self.sum = 0

def main():
    out = []
    s = Stats()
    for v in (62, 75, 58):
        s.add(v)
    s.reset()
    for v in (70, 66, 72):
        s.add(v)
    out.append(s.average()); out.append(s.max)
    return out

got = main()
OPTIONS = {"ア": [69, 75], "イ": [69, 72], "ウ": [67, 75], "エ": [34, 75]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}、実行結果 {got}：" + ("一致" if ok else "不一致")
    if ok: correct.append(mark)
# 参考：reset で max も 0 に戻す読み違いなら 69,72（イ）、reset しないと 6件で 333÷6=55
report(correct, notes)
