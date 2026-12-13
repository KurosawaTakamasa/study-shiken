"""
alg-0296（英字を含む n 進数の文字列を10進数に直す）のトレース表を作るプログラム。
空欄 a に正解（v × n + d）を入れた関数 toDecimal を，s = {"3", "A", "1"}，n = 12 で動かし，
for の繰返しの1回ごとに，i・s[i]・d・v を，トレース表の1行として出力します。
あわせて，a の候補のうち正解だけが Python の int(文字列, 基数) と一致することと，
誤りの選択肢の値がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def digit_of(c):
    return DIGITS.index(c)


A = {
    "v + d × n": lambda v, d, n: v + d * n,
    "(v + d) × n": lambda v, d, n: (v + d) * n,
    "v × n + d": lambda v, d, n: v * n + d,
}


def to_decimal(chars, n, a="v × n + d", trace=False):
    s = Array(chars)
    v = 0
    for i in range(1, s.length + 1):
        d = digit_of(s[i])
        v = A[a](v, d, n)
        if trace:
            emit([i, s[i], d, v])
    return v


EX = ["3", "A", "1"]
CORRECT = to_decimal(EX, 12, trace=True)
assert CORRECT == 553 == int("3A1", 12)


def ok(a):
    for n in (2, 8, 12, 16, 36):
        for text in ("0", "1", "10", "101", "7", "3A1"[: 3 if n > 10 else 1], "1Z"[: 2 if n == 36 else 1]):
            if any(digit_of(ch) >= n for ch in text):
                continue
            if to_decimal(list(text), n, a) != int(text, n):
                return False
    return True


assert [a for a in A if ok(a)] == ["v × n + d"]
CHOICES = {
    "ア": ("v + d × n", 168),
    "イ": ("(v + d) × n", 6636),
    "ウ": ("v × n + d", 267),
    "エ": ("v × n + d", 553),
}
assert [k for k, (a, b) in CHOICES.items() if ok(a) and b == CORRECT] == ["エ"]
assert to_decimal(EX, 12, "v + d × n") == CHOICES["ア"][1]
assert to_decimal(EX, 12, "(v + d) × n") == CHOICES["イ"][1]
assert to_decimal(EX[::-1], 12) == CHOICES["ウ"][1]      # 下の桁から順に処理したと取り違えたとき
