"""
alg-0128（部分和の探索：再帰と枝刈り）のトレース表を作るプログラム。
大域の配列 w ← {2, 4, 5, 7, 9} に対して canMake(1, 16) を動かし，
canMake が呼び出された順に，順番・呼出し（深さを「・」の数で表す）・戻り値・その呼出しで出力した値を，
トレース表の1行として出力する。
最後に，正解の選択肢（イ）だけが「a：出力される値の並び，b：canMake の呼出し回数（最初の呼出しを含む）」
を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


w = Array([2, 4, 5, 7, 9])
rows = []
printed = []


def can_make(k, rest, depth=0, prune=True):
    idx = len(rows)
    rows.append([idx + 1, "・" * depth + f"canMake({k}, {rest})", "", ""])

    def done(v, out=""):
        rows[idx][2] = "true" if v else "false"
        rows[idx][3] = out or "－"
        return v

    if rest == 0:
        return done(True)
    if k > w.length:
        return done(False)
    if prune and w[k] > rest:
        return done(False)
    if can_make(k + 1, rest - w[k], depth + 1, prune):
        printed.append(w[k])  # w[k] を出力する
        return done(True, str(w[k]))
    return done(can_make(k + 1, rest, depth + 1, prune))


result = can_make(1, 16)
for r in rows:
    emit(r)
a, b = ", ".join(map(str, printed)), len(rows)
assert result is True and a == "9, 5, 2" and b == 14

# 枝刈りの if がない場合の呼出し回数（誤りの選択肢の値の確認用）
rows.clear()
printed.clear()
can_make(1, 16, prune=False)
no_prune_calls = len(rows)
assert no_prune_calls == 24, no_prune_calls

choices = {
    "ア": ("2, 5, 9", 14),
    "イ": ("9, 5, 2", 14),
    "ウ": ("9, 5, 2", 24),
    "エ": ("7, 5, 4", 14),
    "オ": ("2, 5, 9", 24),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["イ"], ok
