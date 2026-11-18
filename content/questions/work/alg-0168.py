"""
alg-0168（整数からローマ数字への変換）のトレース表を作るプログラム。
空欄 a に正解（n ≧ val[i]）を入れて toRoman(2649) を動かし，記号を r に付け加えるたびに，
i・val[i]・付け加えた記号・n・r を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


VAL = Array([1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1])
SYM = Array(["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"])

CONDS = {
    "n ≧ val[i]": lambda n, v: n >= v,
    "n > val[i]": lambda n, v: n > v,
}


def to_roman(n, a, trace=False):
    r = ""
    for i in range(1, VAL.length + 1):
        guard = 0
        while CONDS[a](n, VAL[i]):
            r += SYM[i]
            n -= VAL[i]
            guard += 1
            assert guard < 10
            if trace:
                emit([i, VAL[i], SYM[i], n, f'"{r}"'])
    return r


assert to_roman(2649, "n ≧ val[i]", trace=True) == "MMDCXLIX"


def roman_value(s):
    """ローマ数字を数に戻す（確かめ用の別の方法）"""
    v = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
    total = 0
    for k, ch in enumerate(s):
        if k + 1 < len(s) and v[ch] < v[s[k + 1]]:
            total -= v[ch]
        else:
            total += v[ch]
    return total


CHOICES = {
    "ア": ("n ≧ val[i]", "MMDCXLIX"),
    "イ": ("n ≧ val[i]", "MMDCXXXXVIIII"),
    "ウ": ("n > val[i]", "MMDCXLVIII"),
    "エ": ("n > val[i]", "MMDCXLIX"),
}


def ok(a, b):
    if any(roman_value(to_roman(n, a)) != n for n in range(1, 4000)):
        return False
    return to_roman(2649, a) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
