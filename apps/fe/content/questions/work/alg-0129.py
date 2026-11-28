"""
alg-0129（勝ち抜き戦で2人の選手が対戦する試合）のトレース表を作るプログラム。
関数 meet の空欄 a に正解（x > y）を入れて meet(2, 4) を動かし、
while の繰返しの1回ごとに、比較の結果・行った処理・処理後の x と y を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（イ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def meet(p, q, cond):
    """cond(x, y) が空欄 a の条件。繰返しが100回を超えたら「終わらない」として None を返す"""
    x = p + 7
    y = q + 7
    count = 0
    while x != y:
        count += 1
        if count > 100:
            return None
        if cond(x, y):
            x = div(x, 2)
        else:
            y = div(y, 2)
    return x


def trace_meet(p, q):
    """正解の条件（x > y）で meet(p, q) を動かし、トレース表の行を出力する"""
    x = p + 7
    y = q + 7
    emit(["開始", "－", "－", x, y])
    count = 0
    while x != y:
        count += 1
        if x > y:
            judge = f"{x} > {y} は真"
            x = div(x, 2)
            act = "x ← x ÷ 2 の商"
        else:
            judge = f"{x} > {y} は偽"
            y = div(y, 2)
            act = "y ← y ÷ 2 の商"
        emit([count, judge, act, x, y])
    return x


result = trace_meet(2, 4)
assert result == 2

# 解答群の確かめ（a の条件、b の値）
conds = {"x > y": lambda x, y: x > y, "x < y": lambda x, y: x < y}
options = {
    "ア": ("x > y", 4),
    "イ": ("x > y", 2),
    "ウ": ("x > y", 5),
    "エ": ("x < y", 2),
    "オ": ("x < y", 1),
}


def correct_meet(p, q):
    """両選手が対戦する試合の番号を、根までの経路（祖先の集合）から別の方法で求める"""
    a, b = p + 7, q + 7
    anc = set()
    while a >= 1:
        anc.add(a)
        a //= 2
    while b not in anc:
        b //= 2
    return b


ok = []
for k, (c, b) in options.items():
    f = conds[c]
    # a の条件で、全ての組 (p, q) について正しい試合番号を返すか
    good_a = all(meet(p, q, f) == correct_meet(p, q) for p in range(1, 9) for q in range(1, 9) if p != q)
    if good_a and meet(2, 4, f) == b:
        ok.append(k)
assert ok == ["イ"], ok
# x < y では終わらないことも確かめる
assert meet(2, 4, conds["x < y"]) is None
