# alg-0218：的当ての得点。空欄 a（条件）と b（繰返し）を当てはめ、
# 問題文の得点の決まり（円周上は内側）と一致するか、5点の合計が c と一致するかを確かめる。
from pseudo import Array, report

cx, cy = 5, 5
r = Array([3, 5, 8])
pt = Array([10, 5, 1])

def score(x, y, cond_a, krange):
    dx = x - cx; dy = y - cy
    d = dx * dx + dy * dy
    for k in krange:
        if cond_a(d, dx, dy, k):
            return pt[k]
    return 0

def truth(x, y):
    # 問題文の決まりを素直に書いたもの（距離の2乗と半径の2乗の比較。円周上は内側）
    d = (x - cx) ** 2 + (y - cy) ** 2
    if d <= 9: return 10
    if d <= 25: return 5
    if d <= 64: return 1
    return 0

UP = range(1, 4)
DOWN = range(3, 0, -1)
A_LT = lambda d, dx, dy, k: d < r[k] * r[k]
A_LE_R = lambda d, dx, dy, k: d <= r[k]
A_ABS = lambda d, dx, dy, k: abs(dx) + abs(dy) <= r[k]
A_LE = lambda d, dx, dy, k: d <= r[k] * r[k]
OPTIONS = {
    "ア": (A_LT, UP, 17),
    "イ": (A_LE_R, UP, 1),
    "ウ": (A_ABS, UP, 16),
    "エ": (A_LE, DOWN, 4),
    "オ": (A_LE, UP, 17),
    "カ": (A_LE, UP, 26),
}
POINTS = [(8, 5), (8, 9), (7, 7), (11, 0), (12, 11)]
GRID = [(x, y) for x in range(-5, 16) for y in range(-5, 16)]   # 円周上の点を含む広い範囲
expected_total = sum(truth(x, y) for x, y in POINTS)
print("期待の合計", expected_total, [truth(x, y) for x, y in POINTS])

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        each = [score(x, y, a, b) for x, y in POINTS]
        total = sum(each)
        grid_ok = all(score(x, y, a, b) == truth(x, y) for x, y in GRID)
        ok = grid_ok and total == c
        notes[mark] = f"各点 {each} 合計 {total}（選択肢の c={c}）／格子点すべてで決まりどおり={grid_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
