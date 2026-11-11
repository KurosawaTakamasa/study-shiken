"""
alg-0149（ジャンプ探索）のトレース表を作るプログラム。
関数 jumpSearch の空欄 a に正解（data[hi] < target）を入れて jumpSearch(data, 23, 3) を動かし，
while の条件の判定と，for で要素を1つずつ調べる処理の1回ごとに，トレース表の1行を JSON の配列で出力します。
あわせて，解答群のうち正解の組合せだけが条件（全ての target で正しい位置を返し，比較回数が b と一致する）を
満たすことを assert で確かめます（確かめの結果は print しません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

DATA = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def jump_search(data, target, w, cond, trace=False):
    """cond(x, target) が空欄 a の条件。戻り値は（見つかった要素番号または −1，for での比較回数）"""
    n = data.length
    lo = 1
    hi = min(w, n)
    while hi < n and cond(data[hi], target):
        if trace:
            emit(["while", lo, hi, f"data[{hi}] ＝ {data[hi]}", f"{data[hi]} < {target}：真"])
        lo = hi + 1
        hi = min(hi + w, n)
    if trace:
        if hi < n:
            emit(["while", lo, hi, f"data[{hi}] ＝ {data[hi]}", f"{data[hi]} < {target}：偽"])
        else:
            emit(["while", lo, hi, "－", f"hi < n が偽"])
    cnt = 0
    for i in range(lo, hi + 1):
        cnt += 1
        if data[i] == target:
            if trace:
                emit([f"for（i ＝ {i}）", lo, hi, f"data[{i}] ＝ {data[i]}", f"一致：{i} を返す"])
            return i, cnt
        if trace:
            emit([f"for（i ＝ {i}）", lo, hi, f"data[{i}] ＝ {data[i]}", f"{data[i]} ≠ {target}"])
    return -1, cnt


CONDS = {
    "data[hi] < target": lambda x, t: x < t,
    "data[hi] ≦ target": lambda x, t: x <= t,
    "data[hi] > target": lambda x, t: x > t,
}

# トレース表（正解の条件で jumpSearch(data, 23, 3)）
pos, cnt = jump_search(Array(DATA), 23, 3, CONDS["data[hi] < target"], trace=True)
assert (pos, cnt) == (8, 2)

# 解答群：(a, b)
CHOICES = {
    "ア": ("data[hi] ≦ target", 2),
    "イ": ("data[hi] < target", 3),
    "ウ": ("data[hi] < target", 2),
    "エ": ("data[hi] > target", 3),
    "オ": ("data[hi] ≦ target", 3),
}


def ok(a, b):
    # 条件1：data にある全ての値・ない値について，仕様どおりの戻り値になる
    for t in range(0, 32):
        expect = DATA.index(t) + 1 if t in DATA else -1
        if jump_search(Array(DATA), t, 3, CONDS[a])[0] != expect:
            return False
    # 条件2：jumpSearch(data, 23, 3) の for での比較回数が b
    return jump_search(Array(DATA), 23, 3, CONDS[a])[1] == b


assert [k for k, (a, b) in CHOICES.items() if ok(a, b)] == ["ウ"]
