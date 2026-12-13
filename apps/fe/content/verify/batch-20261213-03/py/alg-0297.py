# alg-0297：じゃんけんの最大連勝（あいこで途切れない）
from pseudo import Array, mod, report

def wins(x, y):  # x が y に勝つか（グー0>チョキ1、チョキ1>パー2、パー2>グー0）
    return (x, y) in {(0, 1), (1, 2), (2, 0)}

def maxStreak(a, b, f):
    cur = best = 0
    for i in range(1, a.length + 1):
        r = f(a[i], b[i])
        if r == 1:
            cur += 1
            best = max(best, cur)
        elif r == 2:
            cur = 0
    return best

def expected(a, b):
    cur = best = 0
    for x, y in zip(a, b):
        if wins(x, y): cur += 1; best = max(best, cur)
        elif wins(y, x): cur = 0
    return best

F = {"(a-b+3)mod3": lambda x, y: mod(x - y + 3, 3), "(b-a+3)mod3": lambda x, y: mod(y - x + 3, 3)}
A0 = [1, 0, 2, 1, 2, 0, 0, 2, 1, 2]; B0 = [0, 1, 0, 2, 2, 1, 2, 1, 2, 0]
import itertools
EXTRA = [(list(p), list(q)) for p in itertools.product(range(3), repeat=3) for q in itertools.product(range(3), repeat=3)]
OPTIONS = {"ア": ("(a-b+3)mod3", 2), "イ": ("(a-b+3)mod3", 3), "ウ": ("(a-b+3)mod3", 4),
           "エ": ("(b-a+3)mod3", 2), "オ": ("(b-a+3)mod3", 3), "カ": ("(b-a+3)mod3", 4)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    allok = all(maxStreak(Array(p), Array(q), F[a]) == expected(p, q) for p, q in EXTRA)
    got = maxStreak(Array(A0), Array(B0), F[a])
    ok = allok and got == b
    notes[m] = f"a={a}：全729通りで定義どおり={allok}、例の戻り値={got}（定義どおりの値 {expected(A0, B0)}）、b={b}"
    if ok: correct.append(m)
report(correct, notes)
