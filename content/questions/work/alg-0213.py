"""
alg-0213（増加する並びの最も長いもの：各位置で終わる長さを求める動的計画法）のトレース表を作るプログラム。
空欄 a に正解（(seq[j] < seq[i]) and (len[j] + 1 > len[i])）を入れて lis({3, 6, 3, 7, 7, 9, 2}) を動かし，
外側の繰返し（i）の1回ごとに，seq[i]・求めた len[i]・その時点の best を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たし，
誤りの選択肢が，よくある間違いをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 空欄 a の候補（解答群の a の列）
CONDS = {
    "(seq[j] < seq[i]) and (len[j] + 1 > len[i])": lambda s, L, i, j: s[j] < s[i] and L[j] + 1 > L[i],
    "(seq[j] ≦ seq[i]) and (len[j] + 1 > len[i])": lambda s, L, i, j: s[j] <= s[i] and L[j] + 1 > L[i],
    "seq[j] < seq[i]": lambda s, L, i, j: s[j] < s[i],
}
CORRECT_A = "(seq[j] < seq[i]) and (len[j] + 1 > len[i])"


def lis(values, a, trace=False):
    """問題のプログラムどおり。len と best を返す"""
    seq = Array(values)
    n = seq.length
    length = Array([1] * n)  # 擬似言語の len（{n個の 1}）
    best = 0
    for i in range(1, n + 1):
        for j in range(1, i):
            if CONDS[a](seq, length, i, j):
                length[i] = length[j] + 1
        if length[i] > best:
            best = length[i]
        if trace:
            emit([i, seq[i], length[i], best])
    return length.to_list(), best


def run_lengths(values):
    """誤解：連続して増加する区間の長さと取り違えたときの len と最大"""
    out = []
    for k, v in enumerate(values):
        out.append(out[-1] + 1 if k > 0 and values[k - 1] < v else 1)
    return out, max(out)


def fmt(lst):
    return "{" + ", ".join(str(v) for v in lst) + "}"


SEQ = [3, 6, 3, 7, 7, 9, 2]
L_ok, best_ok = lis(SEQ, CORRECT_A, trace=True)
assert (L_ok, best_ok) == ([1, 2, 1, 3, 3, 4, 1], 4)

# 解答群（a，len の内容，戻り値）
CHOICES = {
    "ア": (CORRECT_A, "{1, 2, 1, 3, 3, 4, 1}", "4"),
    "イ": ("(seq[j] ≦ seq[i]) and (len[j] + 1 > len[i])", "{1, 2, 2, 3, 4, 5, 1}", "5"),
    "ウ": ("seq[j] < seq[i]", "{1, 2, 1, 2, 2, 3, 1}", "3"),
    "エ": (CORRECT_A, "{1, 2, 1, 2, 1, 2, 1}", "2"),
    "オ": (CORRECT_A, "{1, 2, 1, 3, 3, 4, 1}", "1"),
}

# 誤りの選択肢が，それぞれの誤解の結果であること
for k in ["イ", "ウ"]:
    L, b = lis(SEQ, CHOICES[k][0])
    assert (fmt(L), str(b)) == CHOICES[k][1:], k
rl, rb = run_lengths(SEQ)
assert (fmt(rl), str(rb)) == CHOICES["エ"][1:]  # 連続して増加する区間と取り違えた
assert CHOICES["オ"][1] == fmt(L_ok) and CHOICES["オ"][2] == str(L_ok[-1])  # 最後の len をそのまま答えた


# 正解の一意性：
#   (1) 空欄 a が仕様どおり（len[i] が「i 番目で終わる，増加する並びの最大の長さ」になる）であること
#       を，全ての並びを調べる方法（総当たり）と，多くの配列で比べて確かめる
#   (2) len の内容と戻り値が，正しいプログラムを SEQ で動かした結果と一致すること
#   の両方を満たすのは「ア」だけ
import itertools
import random


def brute_len(values):
    """各位置で終わる，増加する（等しい値を含まない）並びの最大の長さを，総当たりで求める"""
    n = len(values)
    out = []
    for i in range(n):
        best = 1
        for r in range(1, i + 1):
            for comb in itertools.combinations(range(i), r):
                idx = list(comb) + [i]
                if all(values[idx[k]] < values[idx[k + 1]] for k in range(len(idx) - 1)):
                    best = max(best, len(idx))
        out.append(best)
    return out


def a_is_correct(a):
    rnd = random.Random(213)
    for _ in range(300):
        vals = [rnd.randint(1, 6) for _ in range(rnd.randint(1, 7))]
        L, b = lis(vals, a)
        bl = brute_len(vals)
        if L != bl or b != max(bl):
            return False
    return True


def ok(choice):
    a, lens, ret = choice
    return a_is_correct(a) and lens == fmt(L_ok) and ret == str(best_ok)


assert [k for k, c in CHOICES.items() if ok(c)] == ["ア"]
