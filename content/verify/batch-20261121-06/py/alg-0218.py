# alg-0218：的当ての得点。空欄 a・b の候補で score を作り，5点の合計を求めて記述 c と比べる。
from pseudo import Array, report

cx, cy = 5, 5
r = Array([3, 5, 8]); pt = Array([10, 5, 1])
POINTS = [(8, 5), (8, 9), (7, 7), (11, 0), (12, 11)]

def make_score(a, krange):
    def score(x, y):
        dx = x - cx; dy = y - cy; d = dx * dx + dy * dy
        for k in krange:
            if a(d, k, dx, dy):
                return pt[k]
        return 0
    return score

UP = range(1, 4); DOWN = range(3, 0, -1)
A_LT = lambda d, k, dx, dy: d < r[k] * r[k]
A_LE = lambda d, k, dx, dy: d <= r[k] * r[k]
A_LER = lambda d, k, dx, dy: d <= r[k]
A_ABS = lambda d, k, dx, dy: abs(dx) + abs(dy) <= r[k]
OPTIONS = {
    "ア": (A_LT, UP, 17), "イ": (A_LE, UP, 26), "ウ": (A_LER, UP, 1),
    "エ": (A_ABS, UP, 16), "オ": (A_LE, DOWN, 4), "カ": (A_LE, UP, 17),
}
# 正しい score の条件：円周上は内側（≦），距離の2乗と半径の2乗を比べる，内側の円から順に調べる
def truth(x, y):
    d2 = (x - cx) ** 2 + (y - cy) ** 2
    for rad, p in ((3, 10), (5, 5), (8, 1)):
        if d2 <= rad * rad:
            return p
    return 0
EXTRA = [(5, 5), (8, 5), (5, 10), (13, 5), (14, 5), (0, 0), (9, 9)]  # 境界（円周上）も含む
correct, notes = [], {}
for mark, (a, kr, c) in OPTIONS.items():
    sc = make_score(a, kr)
    vals = [sc(x, y) for x, y in POINTS]
    total = sum(vals)
    agrees = all(sc(x, y) == truth(x, y) for x, y in POINTS + EXTRA)
    ok = agrees and total == c
    notes[mark] = f"得点 {vals} 合計 {total}（選択肢の c={c}），仕様どおりの得点か：{agrees}"
    if ok:
        correct.append(mark)
report(correct, notes)
