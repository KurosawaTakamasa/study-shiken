"""
alg-0150（行と列が昇順に並んだ表の探索〈階段状の探索〉）のトレース表を作るプログラム。
関数 stairSearch の空欄に正解（a：c ← c − 1，b：r ← r + 1）を入れて stairSearch(t, 13) を動かし，
繰返しの1回ごとに，cnt・r・c・t[r, c] と判定を，トレース表の1行として JSON の配列で出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D

TABLE = [
    [1, 4, 7, 11, 15],
    [2, 5, 8, 12, 19],
    [3, 6, 9, 16, 22],
    [10, 13, 14, 17, 24],
]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def stair_search(t, target, a, b, trace=False):
    """a は t[r, c] > target のとき，b はそれ以外（小さいとき）の処理。"c-" か "r+" で指定する"""
    r = 1
    c = t.cols
    cnt = 0
    while r <= t.rows and c >= 1:
        cnt += 1
        v = t[r, c]
        if v == target:
            if trace:
                emit([cnt, r, c, v, f"{v} ＝ {target}：{cnt} を返す"])
            return cnt
        op = a if v > target else b
        if trace:
            sign = ">" if v > target else "<"
            emit([cnt, r, c, v, f"{v} {sign} {target}：" + ("c ← c − 1" if op == "c-" else "r ← r + 1")])
        if op == "c-":
            c -= 1
        else:
            r += 1
    return -1


assert stair_search(Array2D(TABLE), 13, "c-", "r+", trace=True) == 7

CHOICES = {
    "ア": ("c-", "r+", 6),
    "イ": ("r+", "c-", 7),
    "ウ": ("r+", "c-", -1),
    "エ": ("c-", "r+", 7),
    "オ": ("c-", "r+", 8),
}


def ok(a, b, c):
    # 条件1：表にある値は必ず見つかり（戻り値が正），ない値は −1 になる
    values = {v for row in TABLE for v in row}
    for target in range(0, 26):
        res = stair_search(Array2D(TABLE), target, a, b)
        if (target in values) != (res > 0):
            return False
    # 条件2：stairSearch(t, 13) の戻り値が c
    return stair_search(Array2D(TABLE), 13, a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
