# alg-0166：郵便番号の形式の判定。空欄 a・b に各選択肢を入れ、正しい形式・誤った形式の文字列で試す。
import re
from pseudo import report

def is_digit(c):
    return c in "0123456789"

def is_postal(s, a, b):
    digits = 0
    for i in range(1, len(s) + 1):     # 文字の位置は1から
        c = s[i - 1]
        if is_digit(c):
            digits += 1
        elif c == "-" and a(i, digits, s):
            pass
        else:
            return False
    return bool(b(digits, s))

A = {
    "i=4": lambda i, d, s: i == 4,
    "digits=3": lambda i, d, s: d == 3,
    "i=3": lambda i, d, s: i == 3,
}
B = {
    "digits=7": lambda d, s: d == 7,
    "文字数=8": lambda d, s: len(s) == 8,
}
OPTIONS = {
    "ア": ("i=4", "digits=7"), "イ": ("digits=3", "digits=7"), "ウ": ("i=3", "digits=7"),
    "エ": ("i=4", "文字数=8"), "オ": ("digits=3", "文字数=8"),
}

def expected(s):
    return re.fullmatch(r"[0-9]{7}|[0-9]{3}-[0-9]{4}", s) is not None

CASES = ["1234567", "123-4567", "", "-", "123456", "12345678", "123-456", "123-45678", "12-34567",
         "1234-567", "123--4567", "-1234567", "1234567-", "123-4567-", "12a4567", "123 4567",
         "1234-5678", "12345-67", "0000000", "000-0000", "123-456-7"]

correct, notes = [], {}
for mark, (ak, bk) in OPTIONS.items():
    wrong = [s for s in CASES if is_postal(s, A[ak], B[bk]) != expected(s)]
    ok = not wrong
    if ok: correct.append(mark)
    notes[mark] = f"a={ak}, b={bk}：" + ("全ケースで正しく判定" if ok else "判定を誤る入力 " + ", ".join(repr(w) + "→" + str(is_postal(w, A[ak], B[bk])).lower() for w in wrong))
report(correct, notes)
