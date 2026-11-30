# alg-0258：再入可能なロック。空欄 a（release の条件）と b（main の出力）の組
from pseudo import report


class Lock:
    def __init__(self, cond):
        self.owner = ""
        self.count = 0
        self.cond = cond

    def acquire(self, w):
        if self.owner == "":
            self.owner = w
            self.count = 1
            return True
        elif self.owner == w:
            self.count += 1
            return True
        return False

    def release(self, w):
        if self.cond(self, w):
            self.count -= 1
            if self.count == 0:
                self.owner = ""


def main(cond):
    out = ""
    show = lambda r: "○" if r else "×"
    lk = Lock(cond)
    out += show(lk.acquire("A"))
    out += show(lk.acquire("A"))
    lk.release("A")
    out += show(lk.acquire("B"))
    lk.release("B")
    out += show(lk.acquire("B"))
    lk.release("A")
    out += show(lk.acquire("B"))
    return out


def spec_ok(cond):
    """仕様：所有者以外の release は何もしない。取得回数と同じ回数の解放で手放す。"""
    lk = Lock(cond)
    lk.acquire("A")
    lk.release("B")  # 所有者以外 → 何もしない
    if not (lk.owner == "A" and lk.count == 1):
        return False
    lk.acquire("A")
    lk.release("A")
    if not (lk.owner == "A" and lk.count == 1):
        return False
    lk.release("A")
    return lk.owner == "" and lk.count == 0


A_EQ = lambda self, w: self.owner == w
A_CNT = lambda self, w: self.count > 0
OPTIONS = {
    "ア": (A_EQ, "○○××○"),
    "イ": (A_EQ, "○○○○○"),
    "ウ": (A_EQ, "○×○○×"),
    "エ": (A_CNT, "○○×○○"),
    "オ": (A_CNT, "○○××○"),
}
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    got = main(cond)
    sok = spec_ok(cond)
    ok = sok and got == b
    notes[mark] = f"a が仕様を満たす：{sok}、main の出力 {got}（選択肢の b {b}）"
    if ok:
        correct.append(mark)
report(correct, notes)
