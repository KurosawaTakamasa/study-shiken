# alg-0290：状態パターンの自動改札
from pseudo import report

def make(a_choice):
    class State: pass
    class Closed(State):
        def onTouch(self): return Open(1)
        def onPass(self): return Halt()
        def onReset(self): return Closed()
        def canPass(self): return False
        def label(self): return "閉"
    class Open(State):
        def __init__(self, r): self.remain = r
        def onTouch(self): return Open(self.remain + 1)
        def onPass(self):
            if self.remain > 1:
                return Open(self.remain - 1)
            return Closed()
        def onReset(self): return Open(self.remain)
        def canPass(self): return True
        def label(self): return "開"
    class Halt(State):
        def onTouch(self): return Halt() if a_choice == "Halt()" else Open(1)
        def onPass(self): return Halt()
        def onReset(self): return Closed()
        def canPass(self): return False
        def label(self): return "停止"
    class Gate:
        def __init__(self): self.state, self.count = Closed(), 0
        def touch(self): self.state = self.state.onTouch()
        def pass_(self):
            if self.state.canPass():
                self.count += 1
            self.state = self.state.onPass()
        def reset(self): self.state = self.state.onReset()
    return Gate

def main(a_choice):
    g = make(a_choice)()
    g.touch(); g.touch(); g.pass_(); g.reset(); g.pass_(); g.pass_()
    g.touch(); g.pass_(); g.reset(); g.touch(); g.pass_(); g.pass_()
    return (g.count, g.state.label())

def spec_halt_touch(a_choice):
    # 仕様「停止の状態では，カードをタッチしても…停止の状態のままである」
    g = make(a_choice)()
    g.pass_()        # 閉で通過 → 停止
    g.touch()
    return g.state.label() == "停止"

OPTIONS = {"ア": ("Halt()", (3, "停止")), "イ": ("Halt()", (4, "閉")), "ウ": ("Halt()", (4, "停止")),
           "エ": ("Open(1)", (3, "停止")), "オ": ("Open(1)", (4, "停止"))}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    spec = spec_halt_touch(a)
    got = main(a)
    ok = spec and got == b
    notes[m] = f"a={a}：停止でタッチ後も停止か={spec}、main の出力={got}、b={b}"
    if ok: correct.append(m)
report(correct, notes)
