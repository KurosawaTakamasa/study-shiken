"""
alg-0184（二つの分数の和を約分して求める：通分と最大公約数）のトレース表を作るプログラム。
空欄 a に正解（a × d + b × c），空欄 b に正解（g ← gcd(num, den)）を入れて addFraction(1, 6, 3, 10) を動かし，
num・den を求めた時点，関数 gcd の繰返しの1回ごと，約分した時点の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが「約分した和」を出力することを，
Python の分数（fractions.Fraction）と比べて assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys
from fractions import Fraction

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps(["−" if v == "" else str(v) for v in row], ensure_ascii=False))


def gcd(x, y, trace=False):
    """擬似言語の関数 gcd（余りを使って最大公約数を求める）"""
    while y != 0:
        r = mod(x, y)
        x = y
        y = r
        if trace:
            emit(["gcd の繰返し", "", "", x, y, ""])
    return x


A_OK = "a × d + b × c"
A_SUM = "a + c"
A_SWAP = "a × b + c × d"
B_OK = "g ← gcd(num, den)"
B_BD = "g ← gcd(b, d)"

NUM = {
    A_OK: lambda a, b, c, d: a * d + b * c,
    A_SUM: lambda a, b, c, d: a + c,
    A_SWAP: lambda a, b, c, d: a * b + c * d,
}


def add_fraction(a, b, c, d, ea=A_OK, eb=B_OK, trace=False):
    """擬似言語の手続 addFraction。出力（num，den）を文字列で返す"""
    num = NUM[ea](a, b, c, d)
    den = b * d
    if trace:
        emit(["num，den を求めた", num, den, "", "", ""])
        emit(["gcd(num, den) の呼出し", "", "", num, den, ""])
    g = gcd(num, den, trace) if eb == B_OK else gcd(b, d)
    num = div(num, g)
    den = div(den, g)
    if trace:
        emit(["約分した", num, den, "", "", g])
    return f"{num}，{den}"


def expected(a, b, c, d):
    f = Fraction(a, b) + Fraction(c, d)
    return f"{f.numerator}，{f.denominator}"


ARGS = (1, 6, 3, 10)
CORRECT = add_fraction(*ARGS, trace=True)
assert CORRECT == "7，15" == expected(*ARGS)

CHOICES = {
    "ア": (A_SUM, B_OK, "1，15"),
    "イ": (A_OK, B_BD, "14，30"),
    "ウ": (A_OK, B_OK, "7，60"),
    "エ": (A_OK, B_OK, "1，4"),
    "オ": (A_OK, B_OK, "7，15"),
    "カ": (A_SWAP, B_OK, "3，5"),
}
# 誤りの選択肢の値が，どの誤りから来るかを確かめる
assert add_fraction(*ARGS, eb=B_BD) == "14，30"  # 足す前の分母どうしの最大公約数で約分した
assert add_fraction(*ARGS, ea=A_SUM) == "1，15"  # 分子どうしをそのまま足した
assert add_fraction(*ARGS, ea=A_SWAP) == "3，5"  # 掛ける相手を取り違えた
assert (28 // gcd(28, 60), 60) == (7, 60)  # 約分を分子だけに行った（ウの c）
g = gcd(1 + 3, 6 + 10)
assert ((1 + 3) // g, (6 + 10) // g) == (1, 4)  # 分子どうし・分母どうしを足して約分した（エの c）


def always_right(ea, eb):
    rnd = random.Random(184)
    for _ in range(300):
        a, b, c, d = (rnd.randint(1, 12) for _ in range(4))
        if add_fraction(a, b, c, d, ea, eb) != expected(a, b, c, d):
            return False
    return True


ok = [k for k, (ea, eb, out) in CHOICES.items() if always_right(ea, eb) and out == CORRECT]
assert ok == ["オ"], ok
for k, (ea, eb, out) in CHOICES.items():
    if (ea, eb) != (A_OK, B_OK):
        assert add_fraction(*ARGS, ea, eb) != CORRECT, k
