# alg-0178：参照カウント。プログラム1・2を書き直して実行し、x・y の freed と count を求める。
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
        return Handle(self.buf)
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
    h3 = h2              # h2 と同じインスタンス（2回目の release は何もしない）
    h4 = Handle(y)
    h5 = h4.copy()
    h6 = h5.copy()
    h2.release(); h3.release(); h4.release(); h5.release()
    h4 = h6
    h4.release()
    return x, y

x, y = main()
freed = {(False, False): "なし", (True, False): "x だけ", (False, True): "y だけ", (True, True): "x と y"}[(x.freed, y.freed)]
got = (freed, str(x.count), str(y.count))
OPTIONS = {"ア": ("x だけ", "0", "1"), "イ": ("y だけ", "1", "0"), "ウ": ("x と y", "0", "0"),
           "エ": ("なし", "1", "1"), "オ": ("なし", "2", "1")}
correct, notes = [], {}
for m, exp in OPTIONS.items():
    ok = exp == got
    notes[m] = f"選択肢 {exp}／実行結果 {got}：" + ("一致" if ok else "不一致")
    if ok:
        correct.append(m)
notes["ウ"] += "（h3 を別の窓口と考え x の count も 0 になると誤った）"
notes["エ"] += "（h4 ← h6 の後の release を元の h4 に対するものと考えた誤り）"
report(correct, notes)
