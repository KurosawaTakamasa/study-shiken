"""
alg-0253（後ろに空きのある整列済みの配列へ，もう一つの整列済みの配列を後ろから併合する）のトレース表を作るプログラム。
空欄 a・b に正解（dst[i] > src[j]，j ≧ 1）を入れて mergeInto({4, 6, 9, 0, 0, 0}, 3, {1, 5, 7}, 3) を動かし，
最初の while の1回の繰返しが終わるごと，および2番目の while の1回の繰返しが終わるごとの i，j，k，dst を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての入力で正しく併合でき，かつ c の値とも合うことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


COND = {
    "dst[i] > src[j]": lambda x, y: x > y,
    "dst[i] < src[j]": lambda x, y: x < y,
}
REST = {
    "j ≧ 1": lambda i, j: j >= 1,
    "i ≧ 1": lambda i, j: i >= 1,
}


def merge_into(a_vals, m, b_vals, n, cond, rest, trace=False):
    """擬似言語の mergeInto をそのまま書き直したもの。最初の while を抜けた時点の dst と，最後の dst を返す"""
    dst = Array(a_vals)
    src = Array(b_vals)
    i, j, k = m, n, m + n
    while i >= 1 and j >= 1:
        if COND[cond](dst[i], src[j]):
            dst[k] = dst[i]
            i -= 1
        else:
            dst[k] = src[j]
            j -= 1
        k -= 1
        if trace:
            emit(["最初", i, j, k, fmt(dst)])
    middle = dst.to_list()
    while REST[rest](i, j):
        # 空欄 b を i ≧ 1 にした誤りでも，写すのは src[j]（プログラムの本体は変わらない）
        dst[k] = src[j]
        j -= 1
        k -= 1
        if trace:
            emit(["2番目", i, j, k, fmt(dst)])
    return middle, dst.to_list()


EXAMPLE = ([4, 6, 9, 0, 0, 0], 3, [1, 5, 7], 3)
middle, final = merge_into(*EXAMPLE, "dst[i] > src[j]", "j ≧ 1", trace=True)
assert middle == [4, 4, 5, 6, 7, 9]
assert final == [1, 4, 5, 6, 7, 9]


def safe(a_vals, m, b_vals, n, cond, rest):
    try:
        return merge_into(a_vals, m, b_vals, n, cond, rest)
    except PseudoIndexError:
        return ("error", "error")


def always_correct(cond, rest):
    """値 1〜4 の昇順の並び（長さ 0〜3）の全ての組で，正しく併合できるかを調べる"""
    seqs = [list(s) for L in range(0, 4) for s in itertools.combinations_with_replacement(range(1, 5), L)]
    for x in seqs:
        for y in seqs:
            got = safe(x + [0] * len(y), len(x), y, len(y), cond, rest)[1]
            if got != sorted(x + y):
                return False
    return True


# 前から併合して上書きしてしまう誤り（エの c）：k を 1 から増やしながら小さい方を置くと，dst の値が上書きされる
def front_merge(a_vals, m, b_vals, n):
    dst = Array(a_vals)
    src = Array(b_vals)
    i, j, k = 1, 1, 1
    while i <= m and j <= n:
        if dst[i] <= src[j]:
            dst[k] = dst[i]
            i += 1
        else:
            dst[k] = src[j]
            j += 1
        k += 1
    return dst.to_list()


FRONT = front_merge(*EXAMPLE)
assert FRONT == [1, 1, 1, 1, 0, 0]

CHOICES = {
    "ア": ("dst[i] > src[j]", "i ≧ 1", "{4, 4, 5, 6, 7, 9}"),
    "イ": ("dst[i] > src[j]", "j ≧ 1", "{4, 4, 5, 6, 7, 9}"),
    "ウ": ("dst[i] > src[j]", "j ≧ 1", "{1, 4, 5, 6, 7, 9}"),
    "エ": ("dst[i] > src[j]", "j ≧ 1", "{1, 1, 1, 1, 0, 0}"),
    "オ": ("dst[i] < src[j]", "j ≧ 1", "{4, 6, 9, 1, 5, 7}"),
    "カ": ("dst[i] < src[j]", "i ≧ 1", "{4, 6, 9, 1, 5, 7}"),
}


def ok(cond, rest, c):
    if not always_correct(cond, rest):
        return False
    return c == fmt(safe(*EXAMPLE, cond, rest)[0])


assert [s for s, v in CHOICES.items() if ok(*v)] == ["イ"]
# 誤りの選択肢の c が，それぞれの誤解から出る値であることを確かめる
assert fmt(final) == CHOICES["ウ"][2]
assert fmt(FRONT) == CHOICES["エ"][2]
assert fmt(safe(*EXAMPLE, "dst[i] < src[j]", "j ≧ 1")[0]) == CHOICES["オ"][2]
assert safe(*EXAMPLE, "dst[i] > src[j]", "i ≧ 1")[1] == [4, 4, 5, 6, 7, 9]  # ア：dst[1] が 4 のまま残る
