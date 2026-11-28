"""
alg-0122（最小値と最大値を同時に選ぶ選択ソート）のトレース表を作るプログラム。
空欄 a に正解（mx が lo と等しい）を入れて，大域の配列 data ← {9, 4, 7, 1, 6, 3, 8} に対して minMaxSort() を動かし，
while の繰返しの1回ごとに，lo・hi・見つけた mn と mx・a の条件が成り立ったか・処理後の data を，トレース表の1行として出力する。
最後に，a の候補ごとに動かして，正解の選択肢（ア）だけが「a の字句，b：lo が 2 の回の処理を終えた直後の data」
の両方を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402

INITIAL = [9, 4, 7, 1, 6, 3, 8]


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def run(cond, trace):
    """cond は空欄 a の条件。lo ごとの処理後の data と，最後の data を返す"""
    data = Array(INITIAL)
    snaps = {}

    def swap(x, y):
        tmp = data[x]
        data[x] = data[y]
        data[y] = tmp

    lo, hi = 1, data.length
    while lo < hi:
        mn = lo
        mx = lo
        for i in range(lo + 1, hi + 1):
            if data[i] < data[mn]:
                mn = i
            if data[i] > data[mx]:
                mx = i
        found = (mn, mx)
        swap(lo, mn)
        hit = cond(lo, hi, mn, mx)
        if hit:  # 空欄 a
            mx = mn
        swap(hi, mx)
        snaps[lo] = fmt(data)
        if trace:
            emit([lo, hi, found[0], found[1], "成り立つ" if hit else "成り立たない", fmt(data)])
        lo = lo + 1
        hi = hi - 1
    return snaps, fmt(data)


conds = {
    "mx が lo と等しい": lambda lo, hi, mn, mx: mx == lo,
    "mn が hi と等しい": lambda lo, hi, mn, mx: mn == hi,
    "mx が hi と等しい": lambda lo, hi, mn, mx: mx == hi,
    "mn が mx と等しい": lambda lo, hi, mn, mx: mn == mx,
}

snaps, final = run(conds["mx が lo と等しい"], True)
assert final == "{1, 3, 4, 6, 7, 8, 9}" and snaps[2] == "{1, 3, 7, 4, 6, 8, 9}"

choices = {
    "ア": ("mx が lo と等しい", "{1, 3, 7, 4, 6, 8, 9}"),
    "イ": ("mn が hi と等しい", "{8, 3, 7, 9, 6, 4, 1}"),
    "ウ": ("mx が hi と等しい", "{8, 3, 7, 4, 6, 9, 1}"),
    "エ": ("mx が lo と等しい", "{1, 3, 4, 6, 7, 8, 9}"),
    "オ": ("mn が mx と等しい", "{1, 3, 7, 4, 6, 8, 9}"),
}
ok = []
for c, (cond, b) in choices.items():
    s, fin = run(conds[cond], False)
    if fin == "{1, 3, 4, 6, 7, 8, 9}" and s[2] == b:
        ok.append(c)
assert ok == ["ア"], ok
# 誤りの条件では，このデータを正しく整列できない（解説の確認用）
for cond in ("mn が hi と等しい", "mx が hi と等しい", "mn が mx と等しい"):
    assert run(conds[cond], False)[1] != "{1, 3, 4, 6, 7, 8, 9}"
assert run(conds["mn が hi と等しい"], False)[0][2] == "{8, 3, 7, 9, 6, 4, 1}"
assert run(conds["mx が hi と等しい"], False)[0][2] == "{8, 3, 7, 4, 6, 9, 1}"
