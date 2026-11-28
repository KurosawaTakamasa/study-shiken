# alg-0246：countParts を書き写し，空欄 a・b に各選択肢を入れて実行する。
# 文字の種類で区切る素朴な計算（itertools.groupby）と比べる。
from itertools import groupby
from pseudo import report


def kind(ch):
    if "A" <= ch <= "Z":
        return 1
    if "0" <= ch <= "9":
        return 2
    return 3


def count_parts(s, a, b):
    parts = digit = 0
    prev = b(s)
    for i in range(1, len(s) + 1):
        k = kind(s[i - 1])
        if a(k, prev):
            parts += 1
            if k == 2:
                digit += 1
        prev = k
    return parts, digit


def truth(s):
    g = [k for k, _ in groupby(s, key=kind)]
    return len(g), g.count(2)


A1 = lambda k, prev: k != prev
A2 = lambda k, prev: k != prev and k != 3
B0 = lambda s: 0
BF = lambda s: kind(s[0])
OPTIONS = {"ア": (A1, BF, (6, 2)), "イ": (A1, B0, (7, 3)), "ウ": (A1, B0, (3, 1)),
           "エ": (A2, B0, (5, 3)), "オ": (A2, BF, (4, 2))}
TESTS = ["12AB-3-C45", "AB12-C3", "A", "7", "-", "--", "A-B", "1--2", "ABC"]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    bad = [(s, count_parts(s, a, b), truth(s)) for s in TESTS if count_parts(s, a, b) != truth(s)]
    ex = count_parts("12AB-3-C45", a, b)
    ok = not bad and ex == c
    notes[mark] = f"例の出力 {ex}，c={c}，誤った入力 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    if ok:
        correct.append(mark)
report(correct, notes)
