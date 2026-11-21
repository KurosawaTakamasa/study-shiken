# alg-0186：日付に日数を加える addDays。空欄 a（while の条件）・b（月の繰上げ）・c（addDays(11,20,72) の出力）
from pseudo import Array, mod, report
import datetime

def add_days(m, d, n, cond, step):
    days = Array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
    d = d + n
    guard = 0
    while cond(d, days[m]):
        d = d - days[m]
        m = step(m)
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
    return (m, d)

def expected(m, d, n):
    # うるう年でない年（2025年）で実際の日付を数える
    t = datetime.date(2025, m, d) + datetime.timedelta(days=n)
    return (t.month, t.day)

GT = lambda d, x: d > x
GE = lambda d, x: d >= x
S1 = lambda m: mod(m, 12) + 1
S2 = lambda m: mod(m + 1, 12)
S3 = lambda m: m + 1
OPTIONS = {
    "ア": (GT, S1, (1, 30)),
    "イ": (GT, S1, (1, 31)),
    "ウ": (GT, S2, (1, 31)),
    "エ": (GT, S3, (1, 31)),
    "オ": (GE, S1, (1, 31)),
    "カ": (GE, S1, (2, 0)),
}
CASES = [(4, 24, 14), (11, 20, 72), (12, 31, 1), (1, 31, 28), (2, 28, 1), (1, 1, 30), (6, 15, 400), (12, 1, 30)]

correct, notes = [], {}
for mark, (cond, step, c) in OPTIONS.items():
    try:
        got = [add_days(*x, cond, step) for x in CASES]
        exp = [expected(*x) for x in CASES]
        out = add_days(11, 20, 72, cond, step)
        ok = got == exp and out == c
        notes[mark] = f"addDays(11,20,72) → {out}，全ケース一致={got == exp}，c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
