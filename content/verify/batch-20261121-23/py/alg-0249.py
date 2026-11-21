# alg-0249：Source と Filter が元の Source を共有するときの出力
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
        while v != -1 and self.cond(v, self.m):   # 空欄 a
            v = self.src.next()
        return v

def run(cond, d=(3, 4, 9, 6, 5, 12, 8, 15, 7)):
    s = Source(list(d))
    f2, f3 = Filter(s, 2, cond), Filter(s, 3, cond)
    order = [f2, f3, f2, f3, f2, f3, f2]
    return [f.next() for f in order]

A = {"ne": lambda v, m: mod(v, m) != 0, "eq": lambda v, m: mod(v, m) == 0}
OPTIONS = {
    "ア": ("ne", [4, 9, 6, 12, 8, 15, -1]),
    "イ": ("ne", [4, 3, 6, 9, 12, 6, 8]),
    "ウ": ("ne", [4, 3, 6, 9, 12, 15, 8]),
    "エ": ("eq", [3, 4, 9, 5, 15, 7, -1]),
    "オ": ("eq", [3, 4, 9, 5, 5, 8, 15]),
}

# 空欄 a の単体確認：Filter(Source({1,3,4}),2) の next は 4、要素がなくなったら -1 を返すべき
def filter_ok(cond):
    f = Filter(Source([1, 3, 4]), 2, cond)
    return [f.next(), f.next()] == [4, -1]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = run(A[a])
        ok = filter_ok(A[a]) and got == b
        notes[mark] = f"a={a} の単体確認 {filter_ok(A[a])}、main の出力 {got}、記述の b {b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
