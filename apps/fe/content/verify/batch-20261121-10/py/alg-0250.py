# alg-0250：従量料金と定額料金のうち安い方
from pseudo import Array, report

def cheaper(t, a, b):
    f1 = t * 20
    f2 = 1000 + a(t)
    # 戻り値は「要素数2の整数型の配列」なので Array で作る
    if b(f1, f2):
        return Array([f1, 1])
    return Array([f2, 2])

def spec(t):  # 問題文の料金の説明をそのまま計算した正解
    f1 = t * 20
    f2 = 1000 if t <= 90 else 1000 + (t - 90) * 5
    return Array([f1, 1] if f1 <= f2 else [f2, 2])   # 同じ金額なら従量料金

A1 = lambda t: (t - 90) * 5
A2 = lambda t: max(t - 90, 0) * 5
A3 = lambda t: t * 5
LT = lambda x, y: x < y
LE = lambda x, y: x <= y
OPTIONS = {"ア": (A1, LT), "イ": (A2, LE), "ウ": (A2, LT), "エ": (A1, LE), "オ": (A3, LE)}
# 例 150、境界 50（20×50=1000 で同額）、1、49、51、60、90、91、200
CASES = [150, 1, 30, 49, 50, 51, 60, 89, 90, 91, 200, 1000]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [(t, cheaper(t, a, b).to_list(), spec(t).to_list()) for t in CASES if cheaper(t, a, b) != spec(t)]
    ok = not bad
    notes[mark] = "全ケース一致" if ok else f"不一致（t, 結果, 正しい値）: {bad[:4]}"
    if ok:
        correct.append(mark)
report(correct, notes)
