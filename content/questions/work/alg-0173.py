"""
alg-0173（両方向に交互に比べて交換する整列：シェーカーソート）のトレース表を作るプログラム。
手続 shakerSort を {6, 2, 9, 4, 1, 7} に対して動かし，前向き・後ろ向きの走査が1回終わるたびに，
何回目の繰返しか・走査の向き・走査後の配列・left・right を，トレース表の1行として出力します。
あわせて，解答群のうち正解だけが「while の1回目の繰返しが終わった時点の配列」と一致し，
誤りの選択肢がよくある読み違えの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(a):
    return "{" + ", ".join(str(v) for v in a) + "}"


def shaker(values, rounds=None, backward=True, trace=False):
    a = Array(values)
    n = a.length
    left, right = 1, n
    r = 0
    while left < right:
        r += 1
        for i in range(left, right):  # i を left から right − 1 まで
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
        right -= 1
        if trace:
            emit([r, "前向き", fmt(a), left, right])
        if backward:
            for i in range(right, left, -1):  # i を right から left + 1 まで 1 ずつ減らす
                if a[i - 1] > a[i]:
                    a[i - 1], a[i] = a[i], a[i - 1]
        left += 1
        if trace and backward:
            emit([r, "後ろ向き", fmt(a), left, right])
        if rounds is not None and r == rounds:
            break
    return fmt(a)


DATA = [6, 2, 9, 4, 1, 7]
assert shaker(DATA, trace=True) == "{1, 2, 4, 6, 7, 9}"
CORRECT = shaker(DATA, rounds=1)
assert CORRECT == "{1, 2, 6, 4, 7, 9}"

CHOICES = {
    "ア": "{1, 2, 6, 4, 7, 9}",
    "イ": "{2, 6, 4, 1, 7, 9}",
    "ウ": "{1, 2, 4, 6, 7, 9}",
    "エ": "{2, 1, 6, 4, 7, 9}",
    "オ": "{1, 6, 2, 9, 4, 7}",
}
assert shaker(DATA, rounds=1, backward=False) == CHOICES["イ"]  # 前向きの走査だけで止めた
assert shaker(DATA, rounds=2) == CHOICES["ウ"]  # 2回目の繰返しまで進めた
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]


def one_pass_backward(values, stop):
    """後ろ向きの走査を，i を hi から stop まで減らしながら1回だけ行う（エ・オの確かめ用）"""
    a = Array(values)
    for i in range(a.length, stop - 1, -1):
        if a[i - 1] > a[i]:
            a[i - 1], a[i] = a[i], a[i - 1]
    return a


# エ：後ろ向きの走査を left + 2 で止めた（最後の1回の比較が抜けた）
after_forward = [2, 6, 4, 1, 7, 9]
b = Array(after_forward)
for i in range(5, 2, -1):
    if b[i - 1] > b[i]:
        b[i - 1], b[i] = b[i], b[i - 1]
assert fmt(b) == CHOICES["エ"]
# オ：前向きより先に，後ろ向きの走査を配列全体に行った
assert fmt(one_pass_backward(DATA, 2)) == CHOICES["オ"]
