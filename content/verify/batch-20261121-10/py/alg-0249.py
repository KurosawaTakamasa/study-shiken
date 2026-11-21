# alg-0249：Source と Filter（取出し口の共有）
# 空欄 a に各選択肢の条件を入れて main を実行し，出力の並びが空欄 b と一致するものを選ぶ。
from pseudo import Array, mod, report

class Source:
    def __init__(self, d):
        self.data = Array(d)
        self.pos = 1
    def next(self):
        if self.pos > self.data.length:
            return -1
        v = self.data[self.pos]
        self.pos += 1
        return v

class Filter:
    def __init__(self, s, k, cond):
        self.src, self.m, self.cond = s, k, cond
    def next(self):
        v = self.src.next()
        while v != -1 and self.cond(v, self.m):   # and は左から評価（v=-1 なら右は評価しない）
            v = self.src.next()
        return v

def main(cond, data):
    s = Source(data)
    f2 = Filter(s, 2, cond)
    f3 = Filter(s, 3, cond)
    out = []
    for f in [f2, f3, f2, f3, f2, f3, f2]:
        out.append(f.next())
    return out

A_NE = lambda v, m: mod(v, m) != 0
A_EQ = lambda v, m: mod(v, m) == 0
OPTIONS = {
    "ア": (A_NE, [4, 9, 6, 12, 8, 15, -1]),
    "イ": (A_NE, [4, 3, 6, 9, 12, 6, 8]),
    "ウ": (A_NE, [4, 3, 6, 9, 12, 15, 8]),
    "エ": (A_EQ, [3, 4, 9, 5, 15, 7, -1]),
    "オ": (A_EQ, [3, 4, 9, 5, 5, 8, 15]),
}
DATA = [3, 4, 9, 6, 5, 12, 8, 15, 7]

# a の条件の意味を確かめる：Filter 単独で使ったとき m の倍数だけが返るか
def filter_alone(cond, data, m):
    f = Filter(Source(data), m, cond)
    out = []
    while True:
        v = f.next()
        out.append(v)
        if v == -1:
            return out

correct, notes = [], {}
for mark, (cond, expect_b) in OPTIONS.items():
    try:
        got = main(cond, DATA)
        alone = filter_alone(cond, DATA, 3)
        a_ok = alone == [3, 9, 6, 12, 15, -1]
        ok = a_ok and got == expect_b
        notes[mark] = f"main の出力 {got}／b の記述 {expect_b}／Filter(s,3) 単独 {alone}（倍数だけ: {a_ok}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
