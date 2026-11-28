"""
alg-0254（1ずつ増える番号から一つだけ欠けた整列済みの配列の，欠けた番号を求める二分探索）のトレース表を作るプログラム。
空欄 a・b に正解（data[mid] = s + mid − 1，mid）を入れて findMissing({51, 52, 53, 54, 55, 56, 58, 59, 60}) を動かし，
while の1回の繰返しが終わるごとの mid，data[mid]，s + mid − 1，lo，hi をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての入力で欠けた番号を返し，かつ c・d の値とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "data[mid] = s + mid − 1": lambda data, s, mid: data[mid] == s + mid - 1,
    "data[mid] = s + mid": lambda data, s, mid: data[mid] == s + mid,
}
UPDATE = {
    "mid": lambda mid: mid,
    "mid − 1": lambda mid: mid - 1,
}


def find_missing(values, cond, upd, trace=False):
    """擬似言語の findMissing を書き直したもの。(if の判定の回数, 戻り値) を返す"""
    data = Array(values)
    n = data.length
    s = data[1]
    lo, hi = 1, n
    count = 0
    while lo < hi:
        mid = div(lo + hi, 2)
        count += 1
        if COND[cond](data, s, mid):
            lo = mid + 1
        else:
            hi = UPDATE[upd](mid)
        if trace:
            emit([mid, data[mid], s + mid - 1, lo, hi])
    return count, s + lo - 1


EXAMPLE = [51, 52, 53, 54, 55, 56, 58, 59, 60]
assert find_missing(EXAMPLE, "data[mid] = s + mid − 1", "mid", trace=True) == (3, 57)


def safe(values, cond, upd):
    try:
        return find_missing(values, cond, upd)
    except PseudoIndexError:
        return ("error", "error")


def always_correct(cond, upd):
    """要素数 2〜20，最初の番号 1〜5 で，途中の一つが欠けた全ての配列について，欠けた番号を返すかを調べる"""
    for s in range(1, 6):
        for n in range(2, 21):
            for p in range(2, n + 1):  # p 番目の位置で欠けている（s + p − 1 がない）
                values = [s + i for i in range(n + 1) if i != p - 1]
                if safe(values, cond, upd)[1] != s + p - 1:
                    return False
    return True


CHOICES = {
    "ア": ("data[mid] = s + mid", "mid", 4, 51),
    "イ": ("data[mid] = s + mid − 1", "mid", 3, 57),
    "ウ": ("data[mid] = s + mid − 1", "mid − 1", 2, 56),
    "エ": ("data[mid] = s + mid − 1", "mid", 3, 58),
    "オ": ("data[mid] = s + mid − 1", "mid", 4, 57),
    "カ": ("data[mid] = s + mid − 1", "mid − 1", 3, 57),
}


def ok(cond, upd, c, d):
    return always_correct(cond, upd) and safe(EXAMPLE, cond, upd) == (c, d)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
# 誤りの選択肢の c・d が，それぞれの誤解から出る値であることを確かめる
assert safe(EXAMPLE, "data[mid] = s + mid", "mid") == (4, 51)  # ア：要素番号を0からと考えた式
assert safe(EXAMPLE, "data[mid] = s + mid − 1", "mid − 1") == (2, 56)  # ウ：欠けた位置を通り過ぎる
