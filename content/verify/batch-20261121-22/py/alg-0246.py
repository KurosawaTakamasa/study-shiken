# alg-0246：countParts の空欄 a・b に各選択肢を入れ、例と自分で区切った結果を比べる
import random
from pseudo import report

def kind(ch):
    if "A" <= ch <= "Z": return 1
    if "0" <= ch <= "9": return 2
    return 3

def count_parts(s, a, b):
    parts = 0; digit = 0
    prev = b(s)
    for i in range(1, len(s) + 1):
        k = kind(s[i - 1])
        if a(k, prev):
            parts += 1
            if k == 2: digit += 1
        prev = k
    return (parts, digit)

def brute(s):   # 同じ種類が続く部分ごとに区切る（記号も1部分）
    groups = []
    for ch in s:
        if groups and kind(groups[-1][-1]) == kind(ch): groups[-1] += ch
        else: groups.append(ch)
    return (len(groups), sum(1 for g in groups if kind(g[0]) == 2))

A1 = lambda k, prev: k != prev
A2 = lambda k, prev: (k != prev) and (k != 3)
B_FIRST = lambda s: kind(s[0])
B_ZERO = lambda s: 0
OPTIONS = {"ア": (A1, B_FIRST, (6, 2)), "イ": (A1, B_ZERO, (7, 3)), "ウ": (A1, B_ZERO, (3, 1)),
           "エ": (A2, B_ZERO, (5, 3)), "オ": (A2, B_FIRST, (4, 2))}
random.seed(2)
TESTS = ["AB12-C3", "12AB-3-C45", "A", "-", "7", "--", "A-B", "1--2"]
TESTS += ["".join(random.choice("AB12-") for _ in range(random.randint(1, 8))) for _ in range(300)]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    ex = count_parts("12AB-3-C45", a, b)
    bad = [s for s in TESTS if count_parts(s, a, b) != brute(s)]
    ok = not bad and ex == c
    notes[mark] = f"例の結果 {ex}、c={c}、区切りの数え方と不一致 {len(bad)} 件" + (f"（例 {bad[0]!r}）" if bad else "")
    if ok: correct.append(mark)
report(correct, notes)
