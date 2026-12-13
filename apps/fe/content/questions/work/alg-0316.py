"""
alg-0316（整列済みかどうかの検査と，二つの要素を1回入れ替えるだけで整列済みにできるかどうかの判定）の
トレース表を作るプログラム。
空欄 a・b に正解（data[i] > data[i + 1]，data[j − 1] < data[j]）を入れて，問題文の四つの配列で canFix を動かし，
配列ごとの i，j，入れ替えた後の配列，戻り値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，要素数 2〜6 の全ての並び（値は全て異なる）で
「2要素の入替えを総当たりした結果」と一致し，かつ true を返す配列の個数（c）とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

import itertools

A_GT = "data[i] > data[i + 1]"   # 正解の a（繰返しを終える条件）
A_LT = "data[i] < data[i + 1]"
B_LT = "data[j − 1] < data[j]"   # 正解の b（繰返しを続ける条件）
B_GT = "data[j − 1] > data[j]"


def is_sorted(data):
    for k in range(1, data.length):
        if data[k] > data[k + 1]:
            return False
    return True


def can_fix(values, a, b, info=None):
    """擬似言語の canFix を書き直したもの（data は写しを使う）"""
    data = Array(list(values))
    n = data.length
    i = 1
    j = n
    while i < n:
        if (data[i] > data[i + 1]) if a == A_GT else (data[i] < data[i + 1]):
            break
        i += 1
    if i == n:
        if info is not None:
            info.extend([str(i), "−", "（入れ替えない）"])
        return True
    while (data[j - 1] < data[j]) if b == B_LT else (data[j - 1] > data[j]):
        j -= 1
    data[i], data[j] = data[j], data[i]
    if info is not None:
        info.extend([str(i), str(j), "{" + ", ".join(str(v) for v in data) + "}"])
    return is_sorted(data)


# 問題文の四つの配列
ARRAYS = [
    [1, 6, 3, 4, 5, 2, 7],
    [1, 5, 3, 4, 2, 6, 8, 7],
    [3, 1, 2, 4],
    [1, 2, 4, 3],
]


def count_true(a, b, trace=False):
    count = 0
    for values in ARRAYS:
        info = []
        r = can_fix(values, a, b, info)
        if r:
            count += 1
        if trace:
            row = ["{" + ", ".join(str(v) for v in values) + "}"] + info + ["true" if r else "false"]
            print(json.dumps(row, ensure_ascii=False))
    return count


assert count_true(A_GT, B_LT, trace=True) == 2


def brute(values):
    """整列済みか，どこか2か所を入れ替えると整列済みになるかを，総当たりで調べる（確かめ用の別の方法）"""
    target = sorted(values)
    if list(values) == target:
        return True
    for p in range(len(values)):
        for q in range(p + 1, len(values)):
            w = list(values)
            w[p], w[q] = w[q], w[p]
            if w == target:
                return True
    return False


def always_correct(a, b):
    for n in range(2, 7):
        for values in itertools.permutations(range(1, n + 1)):
            try:
                if can_fix(values, a, b) != brute(values):
                    return False
            except PseudoIndexError:
                return False
    return True


def safe_count(a, b):
    try:
        return count_true(a, b)
    except PseudoIndexError:
        return "範囲の外"


CHOICES = {
    "ア": (A_GT, B_LT, 2),
    "イ": (A_GT, B_LT, 3),
    "ウ": (A_GT, B_GT, 2),
    "エ": (A_LT, B_LT, 2),
    "オ": (A_LT, B_GT, 3),
}


def ok(a, b, c):
    return always_correct(a, b) and safe_count(a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
# 誤りの a・b（ウ・エ・オ）で動かすと，四つの配列のどれでも true を返さない（解説に書く内容）
for key in ("ウ", "エ", "オ"):
    assert safe_count(CHOICES[key][0], CHOICES[key][1]) == 0
