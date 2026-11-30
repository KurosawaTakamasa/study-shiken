"""
alg-0257（動いている間の start と止まっている間の stop を無視するストップウォッチのクラス）のトレース表を作るプログラム。
手続 main の操作を1つ行うたびに，running・startAt・total の値（read のときは戻り値も）を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ウ）だけが，問題文どおりのクラスの動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class StopWatch:
    """restart：動いている間の start も startAt を上書きすると誤解したとき
    read_total：read が動いている間も total だけを返すと誤解したとき
    read_always_add：read が止まっている間も t − startAt を加えると誤解したとき"""

    def __init__(self, restart=False, read_total=False, read_always_add=False):
        self.running = False
        self.startAt = 0
        self.total = 0
        self.restart = restart
        self.read_total = read_total
        self.read_always_add = read_always_add

    def start(self, t):
        if self.restart or not self.running:
            self.running = True
            self.startAt = t

    def stop(self, t):
        if self.running:
            self.total = self.total + (t - self.startAt)
            self.running = False

    def read(self, t):
        if self.read_total:
            return self.total
        if self.running or self.read_always_add:
            return self.total + (t - self.startAt)
        return self.total


def main(trace=False, **kw):
    w = StopWatch(**kw)
    ops = [("start", 10), ("start", 25), ("stop", 40), ("stop", 55),
           ("start", 70), ("read", 85), ("stop", 90), ("read", 100)]
    out = []
    for name, t in ops:
        ret = "―"
        if name == "start":
            w.start(t)
        elif name == "stop":
            w.stop(t)
        else:
            ret = w.read(t)
            out.append(ret)
        if trace:
            emit([f"w.{name}({t})", "true" if w.running else "false", w.startAt, w.total, ret])
    return "，".join(str(v) for v in out)


CORRECT = main(trace=True)
assert CORRECT == "45，50"

CHOICES = {"ア": "30，35", "イ": "30，50", "ウ": "45，50", "エ": "45，80"}
assert main(restart=True) == CHOICES["ア"]
assert main(read_total=True) == CHOICES["イ"]
assert main(read_always_add=True) == CHOICES["エ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
assert len(set(CHOICES.values())) == len(CHOICES)
