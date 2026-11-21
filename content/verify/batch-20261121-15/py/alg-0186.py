# alg-0186：日付に日数を加える。空欄 a・b を当てはめ、例と c（addDays(11,20,72)）を実行で確かめる。
from pseudo import Array, mod, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
A = {"gt": lambda d, days, m: d > days[m], "ge": lambda d, days, m: d >= days[m]}
B = {"modp1": lambda m: mod(m, 12) + 1, "p1mod": lambda m: mod(m + 1, 12), "p1": lambda m: m + 1}
ROWS = [("gt", "modp1", (1, 30)), ("gt", "modp1", (1, 31)), ("gt", "p1mod", (1, 31)),
        ("gt", "p1", (1, 31)), ("ge", "modp1", (1, 31)), ("ge", "modp1", (2, 0))]

def add_days(m, d, n, a, b):
    days = Array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
    d = d + n
    guard = 0
    while a(d, days, m):
        d = d - days[m]
        m = b(m)
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
    return (m, d)

# 正しい日付の計算（Python の datetime、2026 年から数える。2026・2027 年はどちらもうるう年でない）で全体を確かめる
import datetime
def truth(m, d, n):
    t = datetime.date(2026, m, d) + datetime.timedelta(days=n)
    return (t.month, t.day)

TESTS = [(4, 24, 14), (12, 31, 1), (1, 31, 28), (2, 28, 1), (11, 30, 31), (12, 1, 400), (1, 1, 30)]
correct, notes = [], {}
for mark, (a, b, c) in zip(MARKS, ROWS):
    try:
        cres = add_days(11, 20, 72, A[a], B[b])
        others = [add_days(m, d, n, A[a], B[b]) for m, d, n in TESTS]
        exp = [truth(m, d, n) for m, d, n in TESTS[:6]]
        ok_prog = others[:6] == exp and others[0] == (5, 8)
        ok = ok_prog and cres == c
        notes[mark] = f"c の計算結果 {cres}（解答群 {c}）、境界の結果 {others}、正しい日付 {exp}、プログラム正={ok_prog}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
