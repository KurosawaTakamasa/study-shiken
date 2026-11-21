# alg-0178：参照カウント。プログラム1・2をそのまま書き直して実行し、(a, b, c) を各選択肢と比べる。
from pseudo import report

class Buffer:
    def __init__(self):
        self.count = 0
        self.freed = False

class Handle:
    def __init__(self, b):
        self.buf = b
        self.released = False
        b.count += 1
    def copy(self):
        h = Handle(self.buf)
        return h
    def release(self):
        if self.released:
            return
        self.released = True
        self.buf.count -= 1
        if self.buf.count == 0:
            self.buf.freed = True

def main():
    x = Buffer(); y = Buffer()
    h1 = Handle(x)
    h2 = h1.copy()
    h3 = h2               # 同じインスタンスを参照（h3.release は2回目なので何もしない）
    h4 = Handle(y)
    h5 = h4.copy()
    h6 = h5.copy()
    h2.release(); h3.release(); h4.release(); h5.release()
    h4 = h6
    h4.release()
    return x, y

x, y = main()
freed = [n for n, o in (("x", x), ("y", y)) if o.freed]
a = {(): "なし", ("x",): "x だけ", ("y",): "y だけ", ("x", "y"): "x と y"}[tuple(freed)]
got = (a, str(x.count), str(y.count))
OPTIONS = {"ア": ("x だけ", "0", "1"), "イ": ("y だけ", "1", "0"), "ウ": ("x と y", "0", "0"),
           "エ": ("なし", "1", "1"), "オ": ("なし", "2", "1")}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {got} → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
