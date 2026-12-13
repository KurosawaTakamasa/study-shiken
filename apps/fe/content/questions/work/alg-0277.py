"""
alg-0277（区間への一括の加算を，両端の印だけ付けて最後に累積する：差分の配列）のトレース表を作るプログラム。
空欄 a，b に正解（diff[r[k] + 1] ← diff[r[k] + 1] − v[k]，result[i − 1] + diff[i]）を入れて，
n ＝ 6，申込み (2〜4日目に3人)，(1〜2日目に5人)，(4〜6日目に2人) で関数 staff を動かし，
申込みを1件処理するたびの diff と，累積した後の result を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ウ）の組合せだけが，でたらめに作った申込みの全てで
「1日ずつ足した結果」の見本と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def a_r(diff, r, v):
    diff[r] = diff[r] - v


def a_r1_minus(diff, r, v):
    diff[r + 1] = diff[r + 1] - v


def a_r1_plus(diff, r, v):
    diff[r + 1] = diff[r + 1] + v


A = {
    "diff[r[k]] ← diff[r[k]] − v[k]": a_r,
    "diff[r[k] + 1] ← diff[r[k] + 1] − v[k]": a_r1_minus,
    "diff[r[k] + 1] ← diff[r[k] + 1] + v[k]": a_r1_plus,
}
B = {
    "result[i − 1] + diff[i]": lambda result, diff, i: result[i - 1] + diff[i],
    "diff[i − 1] + diff[i]": lambda result, diff, i: diff[i - 1] + diff[i],
}


def fmt(arr):
    return "{" + ", ".join(str(x).replace("-", "−") for x in arr) + "}"


def staff(n, l_list, r_list, v_list, a, b, trace=False):
    l, r, v = Array(l_list), Array(r_list), Array(v_list)
    diff = Array.of_length(n + 1, 0)
    result = Array.of_length(n, 0)
    for k in range(1, l.length + 1):
        diff[l[k]] = diff[l[k]] + v[k]
        A[a](diff, r[k], v[k])
        if trace:
            emit([f"申込み{k}（{l[k]}〜{r[k]}日目に{v[k]}人）", fmt(diff), "―"])
    result[1] = diff[1]
    for i in range(2, n + 1):
        result[i] = B[b](result, diff, i)
    if trace:
        emit(["累積", fmt(diff), fmt(result)])
    return result.to_list()


def expected(n, l, r, v):
    """見本：申込みごとに，期間の日に1日ずつ足す"""
    out = [0] * n
    for a, b, c in zip(l, r, v):
        for day in range(a, b + 1):
            out[day - 1] += c
    return out


CA, CB = "diff[r[k] + 1] ← diff[r[k] + 1] − v[k]", "result[i − 1] + diff[i]"
EX = (6, [2, 1, 4], [4, 2, 6], [3, 5, 2])
assert staff(*EX, CA, CB, trace=True) == [5, 8, 3, 5, 2, 2] == expected(*EX)

rnd = random.Random(277)
TESTS = [EX]
for _ in range(2000):
    n = rnd.randint(1, 7)
    ls, rs, vs = [], [], []
    for _ in range(rnd.randint(0, 4)):
        a = rnd.randint(1, n)
        ls.append(a)
        rs.append(rnd.randint(a, n))
        vs.append(rnd.randint(1, 5))
    TESTS.append((n, ls, rs, vs))


def ok(a, b):
    try:
        return all(staff(*t, a, b) == expected(*t) for t in TESTS)
    except PseudoIndexError:
        return False


AS, BS = list(A), list(B)
CHOICES = {
    "ア": (AS[0], BS[0]), "イ": (AS[0], BS[1]),
    "ウ": (AS[1], BS[0]), "エ": (AS[1], BS[1]),
    "オ": (AS[2], BS[0]), "カ": (AS[2], BS[1]),
}
assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
# 誤りの選択肢が，問題文の例でどうなるか（choiceNotes の根拠）
assert staff(*EX, *CHOICES["ア"]) == [5, 3, 3, 2, 2, 0]
assert staff(*EX, *CHOICES["イ"]) == [5, 3, -2, -1, -1, -2]
assert staff(*EX, *CHOICES["エ"]) == [5, 8, -2, -3, -1, -3]
assert staff(*EX, *CHOICES["オ"]) == [5, 8, 13, 15, 18, 18]
assert staff(*EX, *CHOICES["カ"]) == [5, 8, 8, 7, 5, 3]
