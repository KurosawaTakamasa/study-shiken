"""
alg-0265（重さの合計が上限を超えない範囲で，並んだ順にエレベーターに乗れる人数）のトレース表を作るプログラム。
空欄 a に正解（total + w[i] ≦ limit）を入れて boardCount({60, 75, 52, 80, 45}, 187) を動かし，
while の条件を調べるたびの i・total・w[i]・total + w[i]・条件の結果 を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，いろいろな入力で「並んだ順に，合計が上限以下になる限り乗せる」
素直な数え方と一致し，かつ b の値とも合うことを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "total < limit": lambda total, wi, limit: total < limit,
    "total ≦ limit": lambda total, wi, limit: total <= limit,
    "total + w[i] < limit": lambda total, wi, limit: total + wi < limit,
    "total + w[i] ≦ limit": lambda total, wi, limit: total + wi <= limit,
}


def board_count(w, limit, a, trace=False):
    """問題文のプログラム。and の左側が false なら右側は評価しない（問題文の注記どおり）"""
    w = Array(w)
    total = 0
    i = 1
    while True:
        if not (i <= w.length):
            if trace:
                emit([i, total, "−", "−", "false（i ≦ wの要素数 が false）"])
            break
        ok = A[a](total, w[i], limit)
        if trace:
            emit([i, total, w[i], total + w[i], "true" if ok else "false"])
        if not ok:
            break
        total = total + w[i]
        i = i + 1
    return i - 1, total


def reference(w, limit):
    """並んだ順に，乗せても合計が limit 以下なら乗せ，超えるならそこで打ち切る（確かめ用）"""
    total, n = 0, 0
    for x in w:
        if total + x > limit:
            break
        total += x
        n += 1
    return n


W, LIMIT = [60, 75, 52, 80, 45], 187
CA = "total + w[i] ≦ limit"
n, total = board_count(W, LIMIT, CA, trace=True)
assert (n, total) == (3, 187)
assert n == reference(W, LIMIT)

CHOICES = {
    "ア": ("total < limit", 3),
    "イ": ("total ≦ limit", 4),
    "ウ": ("total + w[i] < limit", 2),
    "エ": ("total + w[i] ≦ limit", 3),
}
# 各選択肢の b は，その選択肢の a で例を動かしたときの戻り値（choiceNotes の根拠）
for k, (a, b) in CHOICES.items():
    assert board_count(W, LIMIT, a)[0] == b, k
# ア：この例では 3 になるが，乗せた後で調べるので上限を超えることがある（limit が 180 なら合計 187 で 3 人）
assert board_count(W, 180, "total < limit") == (3, 187)
assert reference(W, 180) == 2
# イ：上限を超える4人目（80kg）まで乗せてしまう
assert board_count(W, LIMIT, "total ≦ limit") == (4, 267)

# 空欄 a は，いろいろな入力で素直な数え方と一致するものでなければならない
cases = [(list(ws), lim) for ws in itertools.product([20, 40, 60], repeat=4) for lim in range(0, 260, 20)]
ok_a = [a for a in A if all(board_count(ws, lim, a)[0] == reference(ws, lim) for ws, lim in cases)]
assert ok_a == [CA], ok_a
hit = [k for k, (a, b) in CHOICES.items() if a in ok_a and b == reference(W, LIMIT)]
assert hit == ["エ"], hit
