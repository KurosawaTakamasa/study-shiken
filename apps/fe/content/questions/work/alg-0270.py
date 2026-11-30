"""
alg-0270（数字の並びを1桁か2桁ずつ区切って番号に読む方法の数を求める再帰関数）のトレース表を作るプログラム。
空欄 a・b に正解（1，digits[p] × 10 + digits[p + 1] ≦ 26）を入れて，digits が {1, 2, 6, 2, 7} のときに ways(1) を動かし，
ways が値を返すごとの「p，戻り値」をトレース表の1行として出力します（値を返した順）。
あわせて，解答群のうち正解の組合せだけが，全ての数字の並びで「区切り方を全て数えた数」と一致し，
かつ c・d の値とも合うことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

B_LE26 = "digits[p] × 10 + digits[p + 1] ≦ 26"
B_LT26 = "digits[p] × 10 + digits[p + 1] < 26"
B_EACH = "(digits[p] ≦ 2) and (digits[p + 1] ≦ 6)"
B_FIRST = "digits[p] ≦ 2"

COND = {
    B_LE26: lambda x, y: x * 10 + y <= 26,
    B_LT26: lambda x, y: x * 10 + y < 26,
    B_EACH: lambda x, y: x <= 2 and y <= 6,
    B_FIRST: lambda x, y: x <= 2,
}


def run(values, a, b, trace=False):
    """擬似言語の ways(1) を動かす。(戻り値, ways が呼び出された回数) を返す"""
    digits = Array(values)
    n = digits.length
    calls = 0

    def ways(p):
        nonlocal calls
        calls += 1
        if p > n:
            result = a
        elif digits[p] == 0:
            result = 0
        else:
            result = ways(p + 1)
            if p + 1 <= n and COND[b](digits[p], digits[p + 1]):
                result = result + ways(p + 2)
        if trace:
            print(json.dumps([str(p), str(result)], ensure_ascii=False))
        return result

    return ways(1), calls


EXAMPLE = [1, 2, 6, 2, 7]
assert run(EXAMPLE, 1, B_LE26, trace=True) == (3, 13)


def brute(values):
    """全ての区切り方を作って，どの部分も 1〜26 の番号として読めるものを数える（確かめ用の別の方法）"""
    s = "".join(map(str, values))
    count = 0
    for cuts in itertools.product([False, True], repeat=len(s) - 1):
        parts, cur = [], s[0]
        for ch, cut in zip(s[1:], cuts):
            if cut:
                parts.append(cur)
                cur = ch
            else:
                cur += ch
        parts.append(cur)
        if all(len(x) <= 2 and x[0] != "0" and 1 <= int(x) <= 26 for x in parts):
            count += 1
    return count


def always_correct(a, b):
    """長さ 1〜5 の全ての数字の並び（0〜9）で，区切り方の数と一致するかを調べる"""
    for n in range(1, 6):
        for values in itertools.product(range(10), repeat=n):
            if run(list(values), a, b)[0] != brute(list(values)):
                return False
    return True


CHOICES = {
    "ア": (0, B_LE26, 0, 13),
    "イ": (1, B_LT26, 2, 10),
    "ウ": (1, B_LE26, 3, 13),
    "エ": (1, B_EACH, 3, 13),
    "オ": (1, B_FIRST, 6, 16),
}


def ok(a, b, c, d):
    return always_correct(a, b) and run(EXAMPLE, a, b) == (c, d)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
# 誤りの選択肢の c・d が，その a・b で動かしたときの値であることを確かめる
for key, (a, b, c, d) in CHOICES.items():
    assert run(EXAMPLE, a, b) == (c, d), key
# エ：この例では正しく見えるが，19 のように 1 の位が 7 以上の番号を読めない
assert run([1, 9], 1, B_EACH)[0] == 1 and brute([1, 9]) == 2
