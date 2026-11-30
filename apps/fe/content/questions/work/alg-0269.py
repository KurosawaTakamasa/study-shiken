"""
alg-0269（値の大きさの割合から調べる位置を決める探索：補間探索）のトレース表を作るプログラム。
空欄 a・b に正解を入れて search({1, 2, 4, 8, 16, 32, 64, 128}, 16) を動かし，
pos を求める行を実行するごとの lo，hi，pos，data[pos] をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての入力で正しい要素番号を返し，
かつ c・d の値とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_INTERP = "lo + ((target − data[lo]) × (hi − lo) ÷ (data[hi] − data[lo]) の商)"
A_HALF = "lo + ((hi − lo) ÷ 2 の商)"
B_FULL = "(lo ≦ hi) and (data[lo] ≦ target) and (target ≦ data[hi])"
B_LOHI = "lo ≦ hi"


class Endless(Exception):
    """繰返しが終わらない（または 0 で割る）ことを表す"""


def search(values, target, a, b, trace=False):
    """擬似言語の search を書き直したもの。(pos を求めた回数, 戻り値) を返す"""
    data = Array(values)
    lo, hi = 1, data.length
    count = 0
    for _ in range(1000):  # 終わらない繰返しを見つけるための上限
        if b == B_FULL:
            # and は左から順に調べ，偽が見つかればそこで止まる（範囲の外の要素は読まない）
            go = lo <= hi and data[lo] <= target and target <= data[hi]
        else:
            go = lo <= hi
        if not go:
            return count, -1
        if data[lo] == target:
            return count, lo
        if a == A_INTERP:
            if data[hi] == data[lo]:
                raise Endless("0 で割る")
            pos = lo + div((target - data[lo]) * (hi - lo), data[hi] - data[lo])
        else:
            pos = lo + div(hi - lo, 2)
        count += 1
        if trace:
            emit([lo, hi, pos, data[pos]])
        if data[pos] == target:
            return count, pos
        elif data[pos] < target:
            lo = pos + 1
        else:
            hi = pos - 1
    raise Endless("繰返しが終わらない")


DATA = [1, 2, 4, 8, 16, 32, 64, 128]
assert search(DATA, 16, A_INTERP, B_FULL, trace=True) == (4, 5)
assert search(DATA, 50, A_INTERP, B_FULL) == (3, -1)


def safe(values, target, a, b):
    try:
        return search(values, target, a, b)
    except (PseudoIndexError, Endless):
        return ("error", "error")


def always_correct(a, b):
    """いろいろな昇順の配列と，ある値・ない値の両方で，正しい要素番号（ないときは −1）を返すかを調べる"""
    arrays = [DATA, [3, 8, 10, 14, 21, 25, 30, 47], [5], [2, 9], [1, 3, 9, 27, 81, 243], [10, 20, 30, 40, 50]]
    for arr in arrays:
        for t in range(min(arr) - 3, max(arr) + 4):
            expect = arr.index(t) + 1 if t in arr else -1
            if safe(arr, t, a, b)[1] != expect:
                return False
    return True


CHOICES = {
    "ア": (A_HALF, B_FULL, 1, 2),
    "イ": (A_INTERP, B_LOHI, 4, 4),
    "ウ": (A_INTERP, B_FULL, 4, 2),
    "エ": (A_INTERP, B_FULL, 4, 3),
    "オ": (A_INTERP, B_FULL, 5, 4),
}


def ok(a, b, c, d):
    """問題文のとおり割合で位置を求めていて，全ての入力で正しく，c・d とも合うか"""
    return a == A_INTERP and always_correct(a, b) and safe(DATA, 16, a, b)[0] == c and safe(DATA, 50, a, b)[0] == d


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# 誤りの選択肢の値が，それぞれの誤解から出る値であることを確かめる
assert safe(DATA, 16, A_HALF, B_FULL)[0] == 1 and safe(DATA, 50, A_HALF, B_FULL)[0] == 2  # ア：二分探索の回数
assert safe(DATA, 16, A_INTERP, B_LOHI)[0] == 4 and safe(DATA, 50, A_INTERP, B_LOHI)[0] == 4  # イ：範囲の外の pos も調べる
assert not always_correct(A_INTERP, B_LOHI)  # イ：target が範囲の外の値になると正しく動かない
assert safe(DATA, 100, A_INTERP, B_LOHI) == ("error", "error")  # lo と hi が 8 になり，0 で割る
assert safe(DATA, 50, A_INTERP, B_FULL)[0] == 3
