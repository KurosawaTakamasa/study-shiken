"""
alg-0245（和が指定した値以上になる連続した区間のうち，最も短いものの長さ：右端を伸ばし，左端を縮める）のトレース表を作るプログラム。
空欄 a，b に正解（sum ≧ s，right − left + 1）を入れて，関数 shortest を shortest({3, 1, 2, 6, 1, 1, 4, 2}, 8) として動かし，
外側の for の繰返しごとに，right・a[right]・加えた直後の sum・while を終えた後の left と sum・best・moves を，
トレース表の1行として出力します。
あわせて，全ての区間を調べた結果と一致すること，誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def shortest(values, s, ge=True, plus_one=True, use_if=False, trace=False):
    """
    ge=False は空欄 a を sum > s にしたとき，plus_one=False は空欄 b を right − left にしたとき，
    use_if=True は内側の while を if にして，1回しか縮めないときの動き。
    戻り値は（関数の戻り値, left ← left + 1 を実行した回数）。
    """
    a = Array(values)
    n = a.length
    best = n + 1
    total = 0
    left = 1
    moves = 0
    for right in range(1, n + 1):
        total = total + a[right]
        added = total
        while (total >= s) if ge else (total > s):
            length = right - left + 1 if plus_one else right - left
            if length < best:
                best = length
            total = total - a[left]
            left = left + 1
            moves = moves + 1
            if use_if:
                break
        if trace:
            emit([right, a[right], added, left, total, "−" if best == n + 1 else best, moves])
    if best == n + 1:
        return 0, moves
    return best, moves


def brute(values, s):
    """全ての連続した区間を調べて，和が s 以上の最も短い長さを求める（区間がなければ 0）"""
    n = len(values)
    lens = [j - i + 1 for i in range(n) for j in range(i, n) if sum(values[i : j + 1]) >= s]
    return min(lens) if lens else 0


DATA = [3, 1, 2, 6, 1, 1, 4, 2]
CORRECT = shortest(DATA, 8, trace=True)
assert CORRECT == (2, 5)
assert CORRECT[0] == brute(DATA, 8)

# 条件を満たす区間がないときは 0 を返す
assert shortest([1, 2, 1], 10)[0] == 0 == brute([1, 2, 1], 10)
# いくつかの配列で，全ての区間を調べた結果と一致することを確かめる
for vals, s in [([2, 3, 1, 2, 4, 3], 7), ([1, 4, 2, 5, 3, 1, 6], 9), ([5], 5), ([1, 1, 1], 4)]:
    assert shortest(vals, s)[0] == brute(vals, s)


def fmt(r):
    return f"{r[0]}，{r[1]}"


CHOICES = {
    "ア": ("sum ≧ s", "right − left + 1", "2，5"),
    "イ": ("sum ≧ s", "right − left + 1", "4，5"),
    "ウ": ("sum ≧ s", "right − left + 1", "2，6"),
    "エ": ("sum ≧ s", "right − left", "1，5"),
    "オ": ("sum > s", "right − left + 1", "3，4"),
}
assert fmt(shortest(DATA, 8, use_if=True)) == CHOICES["イ"][2]  # 内側を if にして縮め切らない
assert fmt(shortest(DATA, 8, plus_one=False)) == CHOICES["エ"][2]  # 長さが1小さい
assert fmt(shortest(DATA, 8, ge=False)) == CHOICES["オ"][2]  # 和が s と等しい区間を見逃す
# ウ：left の最後の値（6）を，進めた回数と取り違えた
assert CHOICES["ウ"][2] == f"{CORRECT[0]}，{CORRECT[1] + 1}"
assert [k for k, (a, b, c) in CHOICES.items() if (a, b, c) == ("sum ≧ s", "right − left + 1", fmt(CORRECT))] == ["ア"]
