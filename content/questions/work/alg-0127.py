"""
alg-0127（再帰下降法による式の計算：相互再帰）のトレース表を作るプログラム。
大域の配列 s ← {"9", "−", "2", "−", "(", "1", "+", "3", ")", "×", "2", "$"} に対して expr() を動かし，
関数（expr，term，factor）が呼び出された順に，順番・呼出し（深さを「・」の数で表す）・呼び出されたときの pos・戻り値を，
トレース表の1行として出力する。
最後に，正解の選択肢（ア）だけが「a：expr() の戻り値，b：factor の呼出し回数」を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


s = Array(["9", "−", "2", "−", "(", "1", "+", "3", ")", "×", "2", "$"])
pos = 1
rows = []
count = {"expr": 0, "term": 0, "factor": 0}


def digit(c):
    return int(c)


def enter(name, depth):
    count[name] += 1
    rows.append([len(rows) + 1, "・" * depth + name + "()", pos, ""])
    return len(rows) - 1


def expr(depth=0):
    global pos
    idx = enter("expr", depth)
    v = term(depth + 1)
    while s[pos] == "+" or s[pos] == "−":
        if s[pos] == "+":
            pos += 1
            v = v + term(depth + 1)
        else:
            pos += 1
            v = v - term(depth + 1)
    rows[idx][3] = v
    return v


def term(depth):
    global pos
    idx = enter("term", depth)
    v = factor(depth + 1)
    while s[pos] == "×":
        pos += 1
        v = v * factor(depth + 1)
    rows[idx][3] = v
    return v


def factor(depth):
    global pos
    idx = enter("factor", depth)
    if s[pos] == "(":
        pos += 1
        v = expr(depth + 1)
        pos += 1  # ")" を読み飛ばす
    else:
        v = digit(s[pos])
        pos += 1
    rows[idx][3] = v
    return v


result = expr()
assert s[pos] == "$"
for r in rows:
    emit(r)
a, b = result, count["factor"]
assert a == -1 and b == 6 and count["expr"] == 2 and count["term"] == 5

choices = {
    "ア": (-1, 6),
    "イ": (6, 6),
    "ウ": (15, 6),
    "エ": (-1, 5),
    "オ": (-1, 7),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["ア"], ok
