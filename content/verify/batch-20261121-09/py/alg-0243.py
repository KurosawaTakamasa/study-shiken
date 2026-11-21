# alg-0243：空欄 a・b に各選択肢を入れた handAngle を，全時刻（h 0〜23，m 0〜58 の偶数）で
# 直接計算した「小さい方の角」と比べる。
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


def truth(h, m):
    lh = 6 * m
    sh = 30 * (h % 12) + m / 2       # 短針の正しい角度
    x = abs(lh - sh) % 360
    return min(x, 360 - x)


OPTIONS = {
    "ア": (lambda h, m: 30 * mod(h, 12), lambda d: d > 180),
    "イ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d > 360),
    "ウ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d > 180),
    "エ": (lambda h, m: 30 * h + div(m, 2), lambda d: d > 180),
    "オ": (lambda h, m: 30 * mod(h, 12) + div(m, 2), lambda d: d < 180),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [(h, m, hand_angle(h, m, a, b), truth(h, m))
           for h in range(24) for m in range(0, 59, 2)
           if hand_angle(h, m, a, b) != truth(h, m)]
    ex = hand_angle(13, 20, a, b)
    ok = not bad and ex == 80
    notes[mark] = f"例 handAngle(13,20)={ex}，誤りの時刻 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    if ok:
        correct.append(mark)
report(correct, notes)
