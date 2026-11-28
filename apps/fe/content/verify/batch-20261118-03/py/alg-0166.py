# alg-0166 の検証：空欄 a・b の各組合せで isPostal を書き直し，
# 文字 {"1", "-", "x"} からなる長さ0〜9の全ての文字列について，問題文の定義（正規表現で表した正しい答え）と比べる。
import itertools, re
from pseudo import report

def is_postal(s, a_cond, b_cond):
    digits = 0
    for i in range(1, len(s) + 1):     # 文字の位置は1から
        c = s[i - 1]
        if c.isdigit():
            digits += 1
        elif c == "-" and a_cond(i, digits):
            pass                        # "-" は数えずに次の文字へ
        else:
            return False
    return bool(b_cond(s, digits))

def spec(s):
    return re.fullmatch(r"[0-9]{7}|[0-9]{3}-[0-9]{4}", s) is not None

A = {"i=3": lambda i, d: i == 3, "i=4": lambda i, d: i == 4, "digits=3": lambda i, d: d == 3}
B = {"digits=7": lambda s, d: d == 7, "文字数=8": lambda s, d: len(s) == 8}
OPTIONS = {
    "ア": ("i=3", "digits=7"), "イ": ("i=4", "digits=7"), "ウ": ("i=4", "文字数=8"),
    "エ": ("digits=3", "digits=7"), "オ": ("digits=3", "文字数=8"),
}
strings = ["".join(p) for L in range(0, 10) for p in itertools.product("1-x", repeat=L)]
assert spec("1234567") and spec("123-4567")
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [s for s in strings if is_postal(s, A[a], B[b]) != spec(s)]
    ex = (is_postal("1234567", A[a], B[b]), is_postal("123-4567", A[a], B[b]))
    notes[mark] = f'例 "1234567"→{ex[0]}，"123-4567"→{ex[1]}／' + (
        "全ての文字列で定義と一致" if not bad else f'定義と違う例 "{bad[0]}"（{is_postal(bad[0], A[a], B[b])} を返す。不一致 {len(bad)} 件）')
    if not bad:
        correct.append(mark)
report(correct, notes)
