"""
alg-0237（値が下がり続けている区間を見つけて逆順にする，整列の前の処理）のトレース表を作るプログラム。
関数 prepareRuns を {6, 4, 4, 2, 8, 9, 7, 3, 5} に対して動かし，外側の while の1回の繰返しが終わるたびに，
i・見つけた区間の終わり j・逆順にした範囲・逆順にした後の a・次の i を，トレース表の1行として出力します。
最後に，処理の後の a を左から調べて数えた連の個数（戻り値）を1行出力します。
あわせて，解答群のうち正解だけが「空欄 a・b に入れて正しく動き，戻り値も合う」組合せであり，
誤りの選択肢がよくある間違い（等しい値を降順の区間に含める，次の開始位置を j にして区間が重なる，
処理する前の連の個数）から来ることを assert で確かめます。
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


def count_runs(a):
    """for の部分：前の要素より小さくなる位置の数 ＋ 1 が，昇順の区間（連）の個数"""
    count = 1
    for k in range(2, a.length + 1):
        if a[k - 1] > a[k]:
            count += 1
    return count


def prepare_runs(values, le=False, next_is_j=False, trace=False, limit=1000):
    """
    le=True … 空欄 a を「a[j + 1] ≦ a[j]」にした（等しい値も降順の区間に含める）
    next_is_j=True … 空欄 b を「j」にした（次に調べ始める位置が区間の終わりと重なる）
    limit 回を超えて繰り返したら「終わらない」として None を返す
    """
    a = Array(values)
    n = a.length
    i = 1
    loops = 0
    while i <= n:
        loops += 1
        if loops > limit:
            return None
        j = i
        # and の左側が false（j が n）のときは，右側の a[j + 1] は評価しない
        while j < n and ((a[j + 1] <= a[j]) if le else (a[j + 1] < a[j])):
            j += 1
        lo, hi = i, j
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]
            lo += 1
            hi -= 1
        new_i = j if next_is_j else j + 1
        if trace:
            emit([i, j, f"{i}〜{j}" if i < j else "なし", fmt(a), new_i])
        i = new_i
    result = count_runs(a)
    if trace:
        emit(["−", "−", "−", fmt(a), f"戻り値 {result}"])
    return (fmt(a), result)


DATA = [6, 4, 4, 2, 8, 9, 7, 3, 5]
CORRECT = prepare_runs(DATA, trace=True)
assert CORRECT == ("{4, 6, 2, 4, 8, 3, 7, 9, 5}", 4)

# 処理する前の a の連の個数
BEFORE = count_runs(Array(DATA))
assert BEFORE == 5

A_OK = "(j < n) and (a[j + 1] < a[j])"
A_NG = "(j < n) and (a[j + 1] ≦ a[j])"
# 解答群（a, b, c）
CHOICES = {
    "ア": (A_OK, "j + 1", 4),
    "イ": (A_OK, "j + 1", 5),
    "ウ": (A_NG, "j + 1", 3),
    "エ": (A_NG, "j + 1", 4),
    "オ": (A_OK, "j", 4),
    "カ": (A_NG, "j", 3),
}


def run_choice(a_text, b_text):
    """空欄 a・b に選択肢を入れて動かした結果（終わらなければ None）"""
    r = prepare_runs(DATA, le=(a_text == A_NG), next_is_j=(b_text == "j"))
    return None if r is None else r[1]


# 等しい値を含めると {6, 4, 4, 2} を一つの区間とみなして {2, 4, 4, 6} にし，連が 3 個になる
assert prepare_runs(DATA, le=True) == ("{2, 4, 4, 6, 8, 3, 7, 9, 5}", 3)
# 次の開始位置を j にすると，1要素の区間（j が i のまま）で i が進まず，終わらない
assert prepare_runs(DATA, next_is_j=True) is None
assert prepare_runs(DATA, le=True, next_is_j=True) is None

# 問題文の決まり（降順の区間は「直前より真に小さい」要素が続く区間。等しい値は含めない）に合う空欄は A_OK と「j + 1」だけ。
# そのうえで c が実際の戻り値と一致する選択肢は「ア」だけであることを確かめる
ok = [k for k, (a_text, b_text, c) in CHOICES.items()
      if a_text == A_OK and b_text == "j + 1" and run_choice(a_text, b_text) == c]
assert ok == ["ア"]
# 誤りの選択肢の由来
assert CHOICES["イ"][2] == BEFORE  # 処理する前の連の個数
assert run_choice(A_NG, "j + 1") == CHOICES["ウ"][2]  # 等しい値を含めたときの戻り値（問題文の決まりに合わない）
assert run_choice(A_NG, "j + 1") != CHOICES["エ"][2]  # 等しい値を含めると戻り値も 4 にはならない
assert run_choice(A_OK, "j") is None and run_choice(A_NG, "j") is None  # 次の開始位置を j にすると終わらない
