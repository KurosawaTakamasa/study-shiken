# alg-0202：満年齢。空欄 a の条件と b の戻り値の組を確かめる。
import datetime
from pseudo import report

def age(by, bm, bd, y, m, d, cond):
    a = y - by
    if cond(bm, bd, m, d):
        a = a - 1
    return a

CONDS = {
    "A1": lambda bm, bd, m, d: (m < bm) and (d < bd),
    "A2": lambda bm, bd, m, d: (m < bm) or ((m == bm) and (d < bd)),
    "A3": lambda bm, bd, m, d: (m < bm) or ((m == bm) and (d <= bd)),
    "A4": lambda bm, bd, m, d: d < bd,
}
OPTIONS = {"ア": ("A1", [18, 18, 18]), "イ": ("A2", [17, 18, 18]), "ウ": ("A2", [17, 17, 18]),
           "エ": ("A3", [17, 17, 18]), "オ": ("A4", [17, 18, 17])}
CALLS = [(2008, 6, 15, 2026, 6, 14), (2008, 6, 15, 2026, 6, 15), (2008, 6, 15, 2026, 7, 3)]

def true_age(by, bm, bd, y, m, d):   # 日付の比較による正しい満年齢
    return y - by - (1 if (m, d) < (bm, bd) else 0)

# 境界：様々な日付で正しい満年齢と一致するか
import itertools
dates = [(1990, mm, dd) for mm in (1, 2, 6, 12) for dd in (1, 14, 15, 16, 28)]
tests = [(b, t) for b in dates for t in [(2026, mm, dd) for mm in (1, 5, 6, 7, 12) for dd in (1, 14, 15, 16, 28)]]
correct, notes = [], {}
for mk, (cn, b) in OPTIONS.items():
    cond = CONDS[cn]
    got = [age(*c, cond) for c in CALLS]
    general = all(age(*bb, *tt, cond) == true_age(*bb, *tt) for bb, tt in tests)
    ok = general and got == b
    notes[mk] = f"a={cn} 戻り値={got} 記述b={b} 一般の日付で正しい={general}"
    if ok:
        correct.append(mk)
report(correct, notes)
