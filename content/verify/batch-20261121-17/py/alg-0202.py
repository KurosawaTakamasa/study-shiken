# alg-0202：空欄 a の各条件で age を実行し、(1)〜(3) の戻り値と b の並びを比べる。
# あわせて、全探索（日付の組合せ）で満年齢の定義どおりかを確かめる。
from datetime import date, timedelta
from pseudo import report

def make_age(cond):
    def age(by, bm, bd, y, m, d):
        a = y - by
        if cond(bm, bd, m, d):
            a = a - 1
        return a
    return age

def true_age(b, t):
    a = t.year - b.year
    if (t.month, t.day) < (b.month, b.day):
        a -= 1
    return a

CONDS = {
    "and": lambda bm, bd, m, d: (m < bm) and (d < bd),
    "or_le": lambda bm, bd, m, d: (m < bm) or (m == bm and d <= bd),
    "d_only": lambda bm, bd, m, d: d < bd,
    "or_lt": lambda bm, bd, m, d: (m < bm) or (m == bm and d < bd),
}
OPTIONS = {
    "ア": ("and", [18, 18, 18]),
    "イ": ("or_le", [17, 17, 18]),
    "ウ": ("d_only", [17, 18, 17]),
    "エ": ("or_lt", [17, 17, 18]),
    "オ": ("or_lt", [17, 18, 18]),
}
CALLS = [(2008, 6, 15, 2026, 6, 14), (2008, 6, 15, 2026, 6, 15), (2008, 6, 15, 2026, 7, 3)]

# 全探索用の日付（2月29日の誕生日は除く）
births = [date(2000, 1, 1) + timedelta(days=k) for k in range(0, 366 * 2, 7)]
births = [x for x in births if not (x.month == 2 and x.day == 29)]
targets = [date(2003, 1, 1) + timedelta(days=k) for k in range(0, 366 * 3, 5)]

def general_ok(age):
    for b in births:
        for t in targets:
            if t > b and age(b.year, b.month, b.day, t.year, t.month, t.day) != true_age(b, t):
                return False, (b, t)
    return True, None

correct, notes = [], {}
for mark, (cname, bvals) in OPTIONS.items():
    age = make_age(CONDS[cname])
    got = [age(*c) for c in CALLS]
    gok, ce = general_ok(age)
    ok = gok and got == bvals
    notes[mark] = f"a={cname}: 戻り値 {got}（b の選択肢 {bvals}）、一般の日付で定義どおり={gok}" + (f"（反例 {ce}）" if ce else "")
    if ok:
        correct.append(mark)
report(correct, notes)
