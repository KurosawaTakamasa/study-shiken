# alg-0266：出勤は15分単位に切り上げ，退勤は切り捨て
from pseudo import div, report

def work(sh, sm, eh, em, a, b):
    s = sh * 60 + sm
    e = eh * 60 + em
    s2 = a(s); e2 = b(e)
    d = e2 - s2
    if d < 0:
        d = 0
    return d

def expected(sh, sm, eh, em):
    import math
    s = sh * 60 + sm; e = eh * 60 + em
    return max(0, (e // 15) * 15 - math.ceil(s / 15) * 15)

OPTIONS = {
    "ア": (lambda s: div(s, 15) * 15, lambda e: div(e, 15) * 15),
    "イ": (lambda s: div(s + 14, 15) * 15, lambda e: div(e, 15) * 15),
    "ウ": (lambda s: div(s + 14, 15) * 15, lambda e: div(e + 14, 15) * 15),
    "エ": (lambda s: (div(s, 15) + 1) * 15, lambda e: div(e, 15) * 15),
}
CASES = [(sh, sm, eh, em) for sh in range(0, 24) for sm in range(60)
         for (eh, em) in [(sh, sm), (sh, min(sm + 7, 59)), (min(sh + 3, 23), 8), (23, 59)]
         if eh * 60 + em >= sh * 60 + sm]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ex = work(8, 52, 17, 8, a, b)
    bad = [c for c in CASES if work(*c, a, b) != expected(*c)]
    ok = not bad and ex == 480
    notes[mark] = f"例(8:52→17:08)={ex}分, 不一致 {len(bad)}件" + (f"（例 {bad[0]} → {work(*bad[0], a, b)}, 期待 {expected(*bad[0])}）" if bad else "")
    if ok:
        correct.append(mark)
report(correct, notes)
