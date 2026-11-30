# alg-0262：単語の並びを逆順にする reverseWords
from pseudo import Array, report


def reverse_words(s, a, b):
    chars = Array(list(s))  # s の i 文字目（1から）
    r = ""
    w = ""
    for i in range(chars.length, 0, -1):
        c = chars[i]
        if c == " ":
            r = r + w + " "
            w = ""
        else:
            w = a(w, c)
    r = b(r, w)
    return r


A1 = lambda w, c: w + c
A2 = lambda w, c: c + w
B1 = lambda r, w: w + r
B2 = lambda r, w: r + " " + w
B3 = lambda r, w: r + w
OPTIONS = {"ア": (A1, B1), "イ": (A1, B2), "ウ": (A1, B3), "エ": (A2, B1), "オ": (A2, B2), "カ": (A2, B3)}
CASES = ["sky is blue", "a", "hello", "ab cd", "the quick brown fox"]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = [reverse_words(s, a, b) for s in CASES]
    exp = [" ".join(reversed(s.split(" "))) for s in CASES]
    ok = got == exp
    notes[mark] = f"結果 {got}"
    if ok:
        correct.append(mark)
report(correct, notes)
