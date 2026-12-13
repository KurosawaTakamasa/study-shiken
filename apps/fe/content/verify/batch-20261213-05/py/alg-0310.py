# alg-0310：3桁ごとのコンマ。空欄 a・b に各選択肢を入れ，1〜10桁の数で Python の書式と比べる。
from pseudo import mod, report

def addComma(s, a, b):
    r = ""
    n = len(s)
    for i in range(1, n + 1):
        r += s[i - 1]
        if a(n, i) and b(n, i):
            r += ","
    return r

A1 = lambda n, i: mod(i, 3) == 0
A2 = lambda n, i: mod(n - i, 3) == 0
A3 = lambda n, i: mod(n - i + 1, 3) == 0
B1 = lambda n, i: i > 1
B2 = lambda n, i: i < n
OPTIONS = {"ア": (A1, B1), "イ": (A1, B2), "ウ": (A2, B1), "エ": (A2, B2), "オ": (A3, B1), "カ": (A3, B2)}
TESTS = ["1234567", "12", "1", "123", "1234", "12345", "123456", "1000000", "9876543210"]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    got = {s: addComma(s, a, b) for s in TESTS}
    bad = {s: g for s, g in got.items() if g != f"{int(s):,}"}
    if not bad:
        correct.append(m)
        notes[m] = f"全テスト一致（1234567→{got['1234567']}，12→{got['12']}）"
    else:
        notes[m] = f"不一致 {bad}"
report(correct, notes)
