"""
alg-0302（文字を並べ替えてできる文字列のうち，辞書の順で k 番目のものを，残りの並べ方の数から1文字ずつ決める再帰）のトレース表を作るプログラム。
空欄 a・b に正解を入れて printKth({"A", "B", "C", "D", "E"}, 68) を動かし，
呼出し1回ごと（chars が空でないとき）の値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての k で辞書の順の k 番目と一致し，c の文字列とも合うことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fact(n):
    """擬似言語の fact（n の階乗。0 の階乗は 1）"""
    if n <= 1:
        return 1
    return n * fact(n - 1)


A1 = "((k − 1) ÷ f の商) + 1"
A2 = "(k ÷ f の商) + 1"
B1 = "k − (idx − 1) × f"
B2 = "k − idx × f"
B3 = "k ÷ f の余り"


def print_kth(char_values, k, a, b, out, trace=False):
    """擬似言語の printKth を書き直したもの。出力する文字を out に足していく"""
    chars = Array(char_values)
    n = chars.length
    if n == 0:
        return
    f = fact(n - 1)
    idx = (k - 1) // f + 1 if a == A1 else k // f + 1
    out.append(chars[idx])  # 範囲の外なら PseudoIndexError
    rest = Array([])
    for i in range(1, n + 1):
        if i != idx:
            rest.append(chars[i])
    next_k = {B1: k - (idx - 1) * f, B2: k - idx * f, B3: k % f}[b]
    if trace:
        emit(["{" + ", ".join(chars) + "}", k, f, idx, chars[idx], next_k])
    print_kth(rest.to_list(), next_k, a, b, out, trace)


def run(chars, k, a, b, trace=False):
    out = []
    try:
        print_kth(chars, k, a, b, out, trace)
    except PseudoIndexError:
        return "error"
    return "".join(out)


CHARS = ["A", "B", "C", "D", "E"]
PERMS = ["".join(p) for p in itertools.permutations(CHARS)]  # 辞書の順に並ぶ
assert run(CHARS, 68, A1, B1, trace=True) == "CEADB" == PERMS[67]


def always_correct(a, b):
    for n in range(1, 6):
        cs = CHARS[:n]
        perms = ["".join(p) for p in itertools.permutations(cs)]
        for k in range(1, len(perms) + 1):
            if run(cs, k, a, b) != perms[k - 1]:
                return False
    return True


CHOICES = {
    "ア": (A1, B1, "CEABD"),
    "イ": (A1, B1, "CEADB"),
    "ウ": (A1, B2, "CEADB"),
    "エ": (A2, B1, "CEBAD"),
    "オ": (A2, B3, "CEBAD"),
}


def ok(a, b, c):
    return always_correct(a, b) and run(CHARS, 68, a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
assert PERMS[66] == "CEABD"  # ア：67 番目（1つ前の並び）
assert PERMS[68] == "CEBAD"  # エ・オ：69 番目
assert run(CHARS, 68, A1, B2) == "error"  # ウ：k が 0 以下になり，範囲の外を読む
assert run(CHARS, 68, A2, B1) == "CEBAD"  # エ：この k では 69 番目が出る
assert run(CHARS, 24, A2, B1) == "BACDE" != PERMS[23]  # エ：k が f の倍数のとき，先頭の文字が1つ先へずれる（24 番目は AEDCB）
assert run(CHARS, 68, A2, B3) == "CEBAD"  # オ：先頭を 0 番目と数える方法になる
assert not always_correct(A2, B3)
