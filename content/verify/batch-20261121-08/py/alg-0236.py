# alg-0236：満点のボーナス付きの合計
from pseudo import Array, report

def score(s, cond):
    n = s.length; total = 0
    for i in range(1, n + 1):
        total += s[i]
        if s[i] == 10:
            for j in range(i + 1, i + 3):
                if cond(j, i, n):
                    total += s[j]
    return total

def model(lst):
    t = sum(lst)
    for i, v in enumerate(lst):
        if v == 10: t += sum(lst[i + 1:i + 3])
    return t

S1, S2 = [10, 10, 10, 5, 2], [2, 10, 5, 3, 10, 10]
EXTRA = [[10], [3, 10, 4], [10, 10], [0, 0, 10, 1]]
OPTIONS = {
    "ア": (lambda j, i, n: j < n, 77, 48),
    "イ": (lambda j, i, n: j <= i + 2, 79, 58),
    "ウ": (lambda j, i, n: j <= n, 62, 55),
    "エ": (lambda j, i, n: j <= n, 79, 58),
    "オ": (lambda j, i, n: j <= n, 37, 40),
}
correct, notes = [], {}
for mark, (cond, b, c) in OPTIONS.items():
    try:
        got = (score(Array(S1), cond), score(Array(S2), cond))
        extra = [score(Array(x), cond) for x in EXTRA]
        ok = got == (b, c) and got == (model(S1), model(S2)) and extra == [model(x) for x in EXTRA]
        notes[mark] = f"戻り値 {got}（b,c は {(b, c)}）、境界 {extra} / 規則どおり {[model(x) for x in EXTRA]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print("規則どおり:", model(S1), model(S2))
report(correct, notes)
