"""
alg-0221（先頭から何個かをまとめて逆順にする操作だけを使う整列）のトレース表を作るプログラム。
空欄 a，b に正解（maxPos，size）を入れて，plates ＝ {4, 1, 3, 2, 5} で sortPlates を動かし，
外側の繰返し（size）の1回ごとに，size・maxPos・逆順にした範囲・その後の plates・cnt を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，要素数1〜6の全ての並びを整列でき，
かつ記述中の c の値（例での戻り値）が合っていることを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def flip(plates, m):
    """plates[1]〜plates[m] を逆順にする（問題文の flip と同じ）"""
    lo, hi = 1, m
    while lo < hi:
        plates[lo], plates[hi] = plates[hi], plates[lo]
        lo += 1
        hi -= 1


ARGS = {
    "maxPos": lambda maxPos, size, n: maxPos,
    "size": lambda maxPos, size, n: size,
    "platesの要素数": lambda maxPos, size, n: n,
}


def sort_plates(plates, a, b, rows=None):
    n = plates.length
    cnt = 0
    for size in range(n, 1, -1):
        maxPos = 1
        for i in range(2, size + 1):
            if plates[i] > plates[maxPos]:
                maxPos = i
        ranges = []
        if maxPos != size:
            if maxPos != 1:
                m = ARGS[a](maxPos, size, n)
                flip(plates, m)
                ranges.append(f"1〜{m}")
                cnt += 1
            m = ARGS[b](maxPos, size, n)
            flip(plates, m)
            ranges.append(f"1〜{m}")
            cnt += 1
        if rows is not None:
            rows.append([size, maxPos, "，".join(ranges) if ranges else "なし", fmt(plates), cnt])
    return cnt


EXAMPLE = [4, 1, 3, 2, 5]

if __name__ == "__main__":
    rows = []
    p = Array(EXAMPLE)
    assert sort_plates(p, "maxPos", "size", rows) == 3
    assert p.to_list() == [1, 2, 3, 4, 5]
    for r in rows:
        emit(r)

    CHOICES = {
        "ア": ("maxPos", "size", 3),
        "イ": ("maxPos", "size", 8),
        "ウ": ("maxPos", "platesの要素数", 3),
        "エ": ("size", "maxPos", 3),
        "オ": ("maxPos", "size", 6),
    }

    def ok(a, b, c):
        for n in range(1, 7):
            for perm in itertools.permutations(range(1, n + 1)):
                q = Array(perm)
                sort_plates(q, a, b)
                if q.to_list() != sorted(perm):
                    return False
        q = Array(EXAMPLE)
        return sort_plates(q, a, b) == c

    assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]

    # 誤答の c の値の根拠
    # イ：省かずに毎回2回ずつ逆順にすると (5 − 1) × 2 ＝ 8 回
    # オ：最小の値を探して範囲の末尾へ送る場合（降順になる）の回数は 6 回
    def count_variant(vals, skip=True, use_min=False):
        pl = list(vals)
        cnt = 0
        for size in range(len(pl), 1, -1):
            mp = 0
            for i in range(1, size):
                if (pl[i] < pl[mp]) if use_min else (pl[i] > pl[mp]):
                    mp = i
            if not skip or mp != size - 1:
                if not skip or mp != 0:
                    pl[: mp + 1] = pl[: mp + 1][::-1]
                    cnt += 1
                pl[:size] = pl[:size][::-1]
                cnt += 1
        return cnt, pl

    assert count_variant(EXAMPLE, skip=False) == (8, [1, 2, 3, 4, 5])
    assert count_variant(EXAMPLE, use_min=True) == (6, [5, 4, 3, 2, 1])
    # ウ・エ は例で整列できない
    q = Array(EXAMPLE); sort_plates(q, "maxPos", "platesの要素数"); assert q.to_list() != [1, 2, 3, 4, 5]
    q = Array(EXAMPLE); sort_plates(q, "size", "maxPos"); assert q.to_list() != [1, 2, 3, 4, 5]
