# alg-0144：二重扉の状態遷移
from pseudo import Array, report

class Door:
    def __init__(self): self.state, self.fails = "閉", 0
    def open(self):
        if self.state == "閉": self.state = "開"; return True
        return False
    def close(self):
        if self.state == "開": self.state = "閉"; return True
        return False
    def lock(self):
        if self.state == "閉": self.state = "施錠"; return True
        return False
    def unlock(self):
        if self.state == "施錠": self.state = "閉"; return True
        return False

def operate(d, other, cmd, interlock=True):
    if cmd == "開ける":
        ok = False if (interlock and other.state == "開") else d.open()
    elif cmd == "閉める":
        ok = d.close()
    elif cmd == "施錠":
        ok = d.lock()
    else:
        ok = d.unlock()
    if ok == False:
        d.fails += 1

def main(interlock=True):
    x, y = Door(), Door()
    who = Array(["X", "X", "Y", "X", "Y", "Y", "X", "Y", "X", "Y", "X"])
    cmd = Array(["開ける", "施錠", "開ける", "閉める", "開ける", "施錠", "開ける", "閉める", "施錠", "開ける", "開ける"])
    for i in range(1, who.length + 1):
        if who[i] == "X": operate(x, y, cmd[i], interlock)
        else: operate(y, x, cmd[i], interlock)
    return [x.fails, y.fails, x.state, y.state]

got = main(); alt = main(interlock=False)
OPTIONS = {"ア": [1, 1, "施錠", "開"], "イ": [3, 2, "開", "開"], "ウ": [3, 2, "施錠", "開"],
           "エ": [3, 3, "施錠", "閉"], "オ": [4, 3, "施錠", "施錠"]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。他方の扉の確認がないと {alt}）"
    if ok: correct.append(m)
report(correct, notes)
