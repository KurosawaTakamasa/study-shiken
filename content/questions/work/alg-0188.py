"""
alg-0188（状態遷移表（二次元配列）を使った数値の表記の検査）のトレース表を作るプログラム。
空欄 a に正解（(state が 3 と等しい) or (state が 5 と等しい)）を入れて，
(1)〜(5) の文字列で isNumber を動かし，1文字調べるたびに，文字・文字の種類・表を引いた後の state を，
繰返しを終えたときに戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文の「正しい表記」の決まりと一致することを
assert で確かめます（print はしません）。
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D

# 行は状態 1〜5，列は文字の種類 1〜4（符号・数字・小数点・その他）
NEXT = [
    [2, 3, 6, 6],
    [6, 3, 6, 6],
    [6, 3, 4, 6],
    [6, 5, 6, 6],
    [6, 5, 6, 6],
]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def kind(c):
    if c in "+-":
        return 1
    if c in "0123456789":
        return 2
    if c == ".":
        return 3
    return 4


ACCEPT = {
    "(state が 3 と等しい) or (state が 5 と等しい)": lambda s: s == 3 or s == 5,
    "(state ≧ 3) and (state ≠ 6)": lambda s: s >= 3 and s != 6,
    "state ≠ 6": lambda s: s != 6,
}
CORRECT_A = "(state が 3 と等しい) or (state が 5 と等しい)"


def is_number(s, a=CORRECT_A, label=None):
    table = Array2D(NEXT)
    state = 1
    i = 1
    while i <= len(s) and state != 6:
        c = s[i - 1]  # s の i 文字目の文字
        state = table[state, kind(c)]
        if label:
            emit([label, i, c, kind(c), state, "−"])
        i += 1
    result = ACCEPT[a](state)
    if label:
        emit([label, "終了", "−", "−", state, "true" if result else "false"])
    return result


def spec(s):
    """問題文の「正しい表記」の決まりを，プログラムとは別の方法（正規表現）で書いたもの"""
    return re.fullmatch(r"[+-]?[0-9]+(\.[0-9]+)?", s) is not None


STRINGS = {"(1)": "+7", "(2)": "-12.5", "(3)": "12.", "(4)": ".5", "(5)": "-"}


def accepted(a, trace=False):
    names = [name for name, s in STRINGS.items() if is_number(s, a, f'{name} "{s}"' if trace else None)]
    return "，".join(names)


CORRECT_B = accepted(CORRECT_A, trace=True)
assert CORRECT_B == "(1)，(2)"
assert CORRECT_B == "，".join(n for n, s in STRINGS.items() if spec(s))

# 正解の条件は，いろいろな文字列で決まりと一致する。ほかの条件は一致しない
SAMPLES = list(STRINGS.values()) + ["", "0", "007", "3.14", "+0.5", "-.5", "1.2.3", "1-2", "+-1", "12a", "a", ".", "+", "1.", "5.0"]
for a in ACCEPT:
    same = all(is_number(s, a) == spec(s) for s in SAMPLES)
    assert same == (a == CORRECT_A), a

CHOICES = {
    "ア": ("(state ≧ 3) and (state ≠ 6)", "(1)，(2)，(3)"),
    "イ": ("state ≠ 6", "(1)，(2)，(3)，(5)"),
    "ウ": (CORRECT_A, "(1)，(2)，(3)"),
    "エ": (CORRECT_A, "(1)，(2)"),
    "オ": (CORRECT_A, "(1)，(2)，(4)"),
    "カ": (CORRECT_A, "(1)，(2)，(3)，(4)"),
}
# ア・イの b は，その a を入れたときの実行の結果（a が決まりに合わないので誤り）
assert accepted(CHOICES["ア"][0]) == CHOICES["ア"][1]
assert accepted(CHOICES["イ"][0]) == CHOICES["イ"][1]
ok = [k for k, (a, b) in CHOICES.items() if a == CORRECT_A and b == CORRECT_B]
assert ok == ["エ"]
assert len(set(CHOICES.values())) == len(CHOICES)
