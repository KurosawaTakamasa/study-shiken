"""
alg-0133（式を表す2分木の値の計算）のトレース表を作るプログラム。
関数 calc の空欄 a に正解（x − y）を入れて calc(1) を動かし、
calc が値を返すたび（返した順）に、節番号 p・sym[p]・x・y・戻り値を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（ア）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 表1 の2分木（節番号 1〜11）。根は節番号 1
sym = Array(["×", "−", "3", "−", "−", "9", "8", "×", "5", "1", "2"])
left = Array([4, 7, 0, 6, 9, 0, 0, 11, 0, 0, 0])
right = Array([2, 5, 0, 8, 10, 0, 0, 3, 0, 0, 0])


def to_int(s):
    assert len(s) == 1 and s.isdigit()
    return int(s)


def calc(p, rev, trace=False):
    """rev が False なら空欄 a は x − y、True なら y − x"""
    if left[p] == 0:
        v = to_int(sym[p])
        if trace:
            emit([p, sym[p], "－", "－", v])
        return v
    x = calc(left[p], rev, trace)
    y = calc(right[p], rev, trace)
    if sym[p] == "+":
        v = x + y
    elif sym[p] == "−":
        v = (y - x) if rev else (x - y)
    else:
        v = x * y
    if trace:
        emit([p, sym[p], x, y, v])
    return v


assert calc(1, False, trace=True) == 12


def infix(p):
    """木を、括弧を補った中置記法の式にする（確かめ用）"""
    if left[p] == 0:
        return sym[p]
    op = {"×": "*", "−": "-", "+": "+"}[sym[p]]
    return f"({infix(left[p])} {op} {infix(right[p])})"


assert infix(1) == "((9 - (2 * 3)) * (8 - (5 - 1)))"
assert eval(infix(1)) == 12

OPTIONS = {
    "ア": (False, 12),
    "イ": (False, 6),
    "ウ": (False, 84),
    "エ": (True, 36),
    "オ": (True, 12),
}
ok = []
for k, (rev, b) in OPTIONS.items():
    # a で、木が表す式の値（Python で計算した値）と一致するか、かつ calc(1) が b か
    if calc(1, rev) == eval(infix(1)) and calc(1, rev) == b:
        ok.append(k)
assert ok == ["ア"], ok
# 誤りの a（y − x）では calc(1) は 36
assert calc(1, True) == 36
