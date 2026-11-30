# alg-0257：StopWatch クラスの出力を求める（空欄は出力の組）
from pseudo import Array, report


class StopWatch:
    def __init__(self):
        self.running = False
        self.startAt = 0
        self.total = 0

    def start(self, t):
        if not self.running:
            self.running = True
            self.startAt = t

    def stop(self, t):
        if self.running:
            self.total = self.total + (t - self.startAt)
            self.running = False

    def read(self, t):
        if self.running:
            return self.total + (t - self.startAt)
        return self.total


def main():
    out = Array()
    w = StopWatch()
    w.start(10)
    w.start(25)
    w.stop(40)
    w.stop(55)
    w.start(70)
    out.append(w.read(85))
    w.stop(90)
    out.append(w.read(100))
    return out.to_list()


got = main()
OPTIONS = {"ア": [30, 35], "イ": [30, 50], "ウ": [45, 50], "エ": [45, 80]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {got} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
