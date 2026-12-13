"""
alg-0297（じゃんけんの手の番号の差を3で割った余りで勝敗を決め，続けて勝った回数の最大を数える）のトレース表を作るプログラム。
空欄 a に正解（(b[i] − a[i] + 3) mod 3）を入れた関数 maxStreak を問題文の配列で動かし，
for の繰返しの1回ごとに，i・a[i]・b[i]・r・cur・best を，トレース表の1行として出力します。
あわせて，a の候補のうち正解だけが「r = 1 のとき A さんの勝ち」になることと，
誤りの選択肢の値がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


EXPR = {
    "(a[i] − b[i] + 3) mod 3": lambda x, y: mod(x - y + 3, 3),
    "(b[i] − a[i] + 3) mod 3": lambda x, y: mod(y - x + 3, 3),
}
# 0：グー，1：チョキ，2：パー。（勝つ手, 負ける手）の組
BEATS = {(0, 1), (1, 2), (2, 0)}


def max_streak(av, bv, expr="(b[i] − a[i] + 3) mod 3", draw_reset=False, last=False, trace=False):
    """draw_reset：あいこでも続けて勝った回数を 0 に戻すと取り違えたとき
    last：best ではなく，最後の cur を答えたとき"""
    a = Array(av)
    b = Array(bv)
    cur = 0
    best = 0
    for i in range(1, a.length + 1):
        r = EXPR[expr](a[i], b[i])
        if r == 1:
            cur = cur + 1
            if cur > best:
                best = cur
        elif r == 2 or draw_reset:
            cur = 0
        if trace:
            emit([i, a[i], b[i], r, cur, best])
    return cur if last else best


def spec_ok(expr):
    """r = 1 が A さんの勝ち，r = 2 が A さんの負け，r = 0 があいこになっているか"""
    for x in range(3):
        for y in range(3):
            want = 0 if x == y else (1 if (x, y) in BEATS else 2)
            if EXPR[expr](x, y) != want:
                return False
    return True


AV = [1, 0, 2, 1, 2, 0, 0, 2, 1, 2]
BV = [0, 1, 0, 2, 2, 1, 2, 1, 2, 0]
CORRECT = max_streak(AV, BV, trace=True)
assert CORRECT == 4
assert [e for e in EXPR if spec_ok(e)] == ["(b[i] − a[i] + 3) mod 3"]
CHOICES = {
    "ア": ("(a[i] − b[i] + 3) mod 3", 2),
    "イ": ("(a[i] − b[i] + 3) mod 3", 3),
    "ウ": ("(a[i] − b[i] + 3) mod 3", 4),
    "エ": ("(b[i] − a[i] + 3) mod 3", 2),
    "オ": ("(b[i] − a[i] + 3) mod 3", 3),
    "カ": ("(b[i] − a[i] + 3) mod 3", 4),
}
assert [k for k, (e, c) in CHOICES.items() if spec_ok(e) and c == CORRECT] == ["カ"]
assert max_streak(AV, BV, "(a[i] − b[i] + 3) mod 3") == CHOICES["ア"][1]
assert max_streak(AV, BV, draw_reset=True) == CHOICES["オ"][1]
assert max_streak(AV, BV, last=True) == CHOICES["エ"][1]
