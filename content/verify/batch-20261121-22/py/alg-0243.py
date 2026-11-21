# alg-0243：空欄 a・b に各選択肢を入れ、全時刻で正しい小さい方の角と比べる
from pseudo import div, mod, report

def hand_angle(h, m, a, b):
    long_hand = 6 * m
    short_hand = a(h, m)
    d = long_hand - short_hand
    if d < 0:
        d = -d
    if b(d):
        d = 360 - d
    return d

def expected(h, m):   # 問題文の定義どおりに独立に計算（実数で）
    lh = 6 * m; sh = (30 * (h % 12) + 0.5 * m) % 360
    d = abs(lh - sh) % 360
    return min(d, 360 - d)

OPTIONS = {
    "ア": (lambda h, m: 30 * mod(h, 12), lambda d: d > 180),
    "イ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d > 360),
    "ウ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d > 180),
    "エ": (lambda h, m: 30 * h + div(m, 2), lambda d: d > 180),
    "オ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d < 180),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ex = hand_angle(13, 20, a, b)
    bad = [(h, m, hand_angle(h, m, a, b), expected(h, m)) for h in range(24) for m in range(0, 60, 2)
           if hand_angle(h, m, a, b) != expected(h, m)]
    ok = ex == 80 and not bad
    notes[mark] = f"handAngle(13,20)={ex}；不一致 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    if ok: correct.append(mark)
report(correct, notes)
