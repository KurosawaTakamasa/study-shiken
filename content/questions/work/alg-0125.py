"""
alg-0125（二分探索を使った挿入ソート）のトレース表を作るプログラム。
空欄 a に正解（data[mid] ≦ key）を入れて，大域の配列 data ← {5, 8, 1, 6, 8, 2, 7} に対して binaryInsertionSort() を動かし，
外側の繰返し（i）の1回ごとに，key・findPos の戻り値 p・その回の比較回数・cmp の累計・処理後の data を，
トレース表の1行として出力する。
最後に，a の候補ごとに動かして，正解の選択肢（オ）だけが条件を満たすことを確かめる（print はしない）。
"""
import json
import operator
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div  # noqa: E402

INITIAL = [5, 8, 1, 6, 8, 2, 7]


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def run(cond, trace):
    """cond は空欄 a の比較（data[mid] と key の比べ方）。cmp の合計と，各回で決まった挿入位置の一覧を返す"""
    data = Array(INITIAL)
    state = {"cmp": 0}
    positions = []

    def find_pos(key, r):
        lo, hi = 1, r + 1
        while lo < hi:
            mid = div(lo + hi, 2)
            state["cmp"] += 1
            if cond(data[mid], key):  # 空欄 a
                lo = mid + 1
            else:
                hi = mid
        return lo

    for i in range(2, data.length + 1):
        key = data[i]
        before = state["cmp"]
        p = find_pos(key, i - 1)
        for j in range(i, p, -1):  # j を i から p + 1 まで 1 ずつ減らす
            data[j] = data[j - 1]
        data[p] = key
        positions.append(p)
        if trace:
            emit([i, key, p, state["cmp"] - before, state["cmp"], fmt(data)])
    return state["cmp"], positions, fmt(data)


cmp_ok, pos_ok, final = run(operator.le, True)
assert cmp_ok == 13 and final == "{1, 2, 5, 6, 7, 8, 8}"


def linear_count():
    """ふつうの挿入ソート（後ろから1つずつ比べる）の比較回数。誤りの選択肢の値の確認用"""
    d = Array(INITIAL)
    c = 0
    for i in range(2, d.length + 1):
        key = d[i]
        j = i - 1
        while j >= 1:
            c += 1
            if d[j] <= key:
                break
            d[j + 1] = d[j]
            j -= 1
        d[j + 1] = key
    return c


cmp_lt, pos_lt, _ = run(operator.lt, False)
assert linear_count() == 14 and cmp_lt == 13
# 「<」にすると，同じ値 8 の挿入位置が変わる（i = 5 で p が 5 ではなく 4 になる）
assert pos_ok[3] == 5 and pos_lt[3] == 4

# 問題文の決まり：挿入位置は「key より大きい最初の要素の位置（なければ r + 1）」
def required_positions():
    d = list(INITIAL)
    res = []
    for i in range(1, len(d)):
        key = d[i]
        sorted_part = d[:i]
        p = next((k + 1 for k, v in enumerate(sorted_part) if v > key), i + 1)
        res.append(p)
        d = sorted_part[: p - 1] + [key] + sorted_part[p - 1:] + d[i + 1:]
    return res


ops = {"data[mid] ≦ key": operator.le, "data[mid] < key": operator.lt, "data[mid] ≧ key": operator.ge}
choices = {
    "ア": ("data[mid] < key", 13),
    "イ": ("data[mid] < key", 14),
    "ウ": ("data[mid] ≦ key", 14),
    "エ": ("data[mid] ≧ key", 13),
    "オ": ("data[mid] ≦ key", 13),
}
ok = []
for c, (cond, b) in choices.items():
    cnt, pos, fin = run(ops[cond], False)
    if pos == required_positions() and fin == "{1, 2, 5, 6, 7, 8, 8}" and cnt == b:
        ok.append(c)
assert ok == ["オ"], ok
