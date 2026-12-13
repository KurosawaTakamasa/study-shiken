"""
alg-0290（状態を表すインスタンスを差し替えて振る舞いを変える自動改札）のトレース表を作るプログラム。
空欄 a に正解（Halt()）を入れて手続 main を動かし，操作を1つ行うたびに，
count の値と，state が参照しているインスタンス（状態）を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ア）だけが a と b の両方で正しいことと，
誤りの選択肢の b がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Closed:
    def __init__(self, cfg):
        self.cfg = cfg

    def on_touch(self):
        return Open(1, self.cfg)

    def on_pass(self):
        # stay_closed：閉の状態で通過しようとしても閉のままと取り違えたとき
        return Closed(self.cfg) if self.cfg.get("stay_closed") else Halt(self.cfg)

    def on_reset(self):
        return Closed(self.cfg)

    def can_pass(self):
        return False

    def label(self):
        return "閉"

    def show(self):
        return "閉"


class Open:
    def __init__(self, remain, cfg):
        self.remain = remain
        self.cfg = cfg

    def on_touch(self):
        return Open(self.remain + 1, self.cfg)

    def on_pass(self):
        if self.remain > 1:
            return Open(self.remain - 1, self.cfg)
        return Closed(self.cfg)

    def on_reset(self):
        return Open(self.remain, self.cfg)

    def can_pass(self):
        return True

    def label(self):
        return "開"

    def show(self):
        return f"開（remain = {self.remain}）"


class Halt:
    def __init__(self, cfg):
        self.cfg = cfg

    def on_touch(self):
        # 空欄 a：Halt() が正解。Open(1) は，停止の状態でもタッチで開くようにしたとき
        return Halt(self.cfg) if self.cfg.get("a", "Halt()") == "Halt()" else Open(1, self.cfg)

    def on_pass(self):
        return Halt(self.cfg)

    def on_reset(self):
        return Closed(self.cfg)

    def can_pass(self):
        return False

    def label(self):
        return "停止"

    def show(self):
        return "停止"


class Gate:
    def __init__(self, cfg):
        self.state = Closed(cfg)
        self.count = 0

    def touch(self):
        self.state = self.state.on_touch()

    def pass_(self):
        if self.state.can_pass():
            self.count = self.count + 1
        self.state = self.state.on_pass()

    def reset(self):
        self.state = self.state.on_reset()


OPS = ["touch", "touch", "pass", "reset", "pass", "pass", "touch", "pass", "reset", "touch", "pass", "pass"]


def main(trace=False, **cfg):
    g = Gate(cfg)
    if trace:
        emit(["Gate()", g.count, g.state.show()])
    for op in OPS:
        {"touch": g.touch, "pass": g.pass_, "reset": g.reset}[op]()
        if trace:
            emit([f"g.{op}()", g.count, g.state.show()])
    return f"{g.count}，{g.state.label()}"


CORRECT = main(trace=True)
assert CORRECT == "3，停止"
CHOICES = {
    "ア": ("Halt()", "3，停止"),
    "イ": ("Halt()", "4，閉"),
    "ウ": ("Halt()", "4，停止"),
    "エ": ("Open(1)", "3，停止"),
    "オ": ("Open(1)", "4，停止"),
}
assert [k for k, (a, b) in CHOICES.items() if a == "Halt()" and b == CORRECT] == ["ア"]
assert main(stay_closed=True) == CHOICES["イ"][1]
assert main(a="Open(1)") == CHOICES["オ"][1] == CHOICES["ウ"][1]
assert len(set(CHOICES.values())) == 5
