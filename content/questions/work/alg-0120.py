"""
alg-0120（記録番号の配列を使った，二つのキーによる整列）のトレース表を作るプログラム。
空欄 a に正解（time[x] < time[y]）を入れて makeOrder() を動かし，
外側の繰返し（i）の1回ごとに，key（記録番号）・挿入した位置・処理後の order をトレース表の1行として出力する。
最後に，a の候補ごとに order を求め，正解の選択肢（エ）だけが条件を満たすことを確かめる（print はしない）。
"""
import json
import operator
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


score = Array([80, 95, 80, 70, 95, 80])
time = Array([12, 15, 9, 8, 15, 12])


def make_order(tie, trace):
    """tie は空欄 a の比較（time[x] と time[y] の比べ方）"""
    order = Array([1, 2, 3, 4, 5, 6])

    def is_before(x, y):
        if score[x] != score[y]:
            return score[x] > score[y]
        return tie(time[x], time[y])  # 空欄 a

    for i in range(2, order.length + 1):
        key = order[i]
        j = i - 1
        while j >= 1:
            if not is_before(key, order[j]):
                break  # 繰返し処理を終了する
            order[j + 1] = order[j]
            j = j - 1
        order[j + 1] = key
        if trace:
            emit([i, key, j + 1, fmt(order)])
    return fmt(order)


correct = make_order(operator.lt, True)
assert correct == "{2, 5, 3, 1, 6, 4}"

ops = {"<": operator.lt, "≦": operator.le, ">": operator.gt}
choices = {
    "ア": ("<", "{4, 1, 3, 6, 2, 5}"),
    "イ": ("≦", "{2, 5, 3, 1, 6, 4}"),
    "ウ": ("≦", "{5, 2, 3, 6, 1, 4}"),
    "エ": ("<", "{2, 5, 3, 1, 6, 4}"),
    "オ": (">", "{2, 5, 1, 6, 3, 4}"),
}
# 説明文の決まり（得点の高い順，同じ得点は所要時間の短い順，両方同じなら記録番号の小さい順）どおりの並び
expected = sorted(range(1, 7), key=lambda r: (-score[r], time[r], r))
assert fmt(expected) == correct
ok = []
for c, (op, b) in choices.items():
    got = make_order(ops[op], False)
    if got == fmt(expected) and b == got:
        ok.append(c)
assert ok == ["エ"], ok
# 誤りの選択肢の a で実際に得られる order（解説の確認用）
assert make_order(operator.le, False) == "{5, 2, 3, 6, 1, 4}"
assert make_order(operator.gt, False) == "{2, 5, 1, 6, 3, 4}"
