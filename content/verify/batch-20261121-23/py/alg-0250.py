# alg-0250：従量料金と定額料金の安い方
from pseudo import Array, report

def cheaper(t, a, b):
    f1 = t * 20
    f2 = 1000 + a(t)
    if b(f1, f2):
        return Array([f1, 1])   # 戻り値は要素数2の整数型の配列
    return Array([f2, 2])

def expected(t):   # 問題文の料金の定義どおりに計算した答え
    f1 = t * 20
    f2 = 1000 if t <= 90 else 1000 + (t - 90) * 5
    return Array([f1, 1] if f1 <= f2 else [f2, 2])   # 同じ金額なら従量料金

lt = lambda x, y: x < y
le = lambda x, y: x <= y
OPTIONS = {
    "ア": (lambda t: (t - 90) * 5, lt),
    "イ": (lambda t: (t - 90) * 5, le),
    "ウ": (lambda t: max(t - 90, 0) * 5, lt),
    "エ": (lambda t: max(t - 90, 0) * 5, le),
    "オ": (lambda t: t * 5, le),
}
CASES = list(range(1, 301))   # 50分（同額 1000円）、90分境界、150分（例）を含む
assert expected(150).to_list() == [1300, 2] and expected(50).to_list() == [1000, 1]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [t for t in CASES if cheaper(t, a, b).to_list() != expected(t).to_list()]
    ok = not bad and cheaper(150, a, b).to_list() == [1300, 2]
    notes[mark] = f"t=150 → {cheaper(150, a, b)}、t=50 → {cheaper(50, a, b)}、t=60 → {cheaper(60, a, b)}、不一致 {len(bad)} 件（例 {bad[:3]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
