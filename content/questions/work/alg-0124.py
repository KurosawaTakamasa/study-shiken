"""
alg-0124（バケットを使った基数ソート）のトレース表を作るプログラム。
大域の配列 data ← {42, 17, 85, 31, 47, 12, 80, 35} に対して radixSort()（radixPass(1)，radixPass(10) の順）を動かし，
radixPass の呼出しごとに，中身の入ったバケット（k と中身）と処理後の data を，トレース表の1行として出力する。
最後に，呼出しの順序を逆にした場合（radixPass(10)，radixPass(1) の順）も動かし，
正解の選択肢（ウ）だけが「a：radixPass(1) の直後の data，b：順序を逆にした場合の最後の data」を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div, mod  # noqa: E402

INITIAL = [42, 17, 85, 31, 47, 12, 80, 35]
data = Array(INITIAL)


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def radix_pass(d, trace):
    bucket = Array([Array([]) for _ in range(10)])  # 10個の，要素数0の配列
    for i in range(1, data.length + 1):
        k = mod(div(data[i], d), 10) + 1
        bucket[k].append(data[i])
    p = 1
    for k in range(1, 11):
        for m in range(1, bucket[k].length + 1):
            data[p] = bucket[k][m]
            p = p + 1
    if trace:
        filled = " ".join(f"[{k}]{fmt(bucket[k])}" for k in range(1, 11) if bucket[k].length > 0)
        emit([f"radixPass({d})", filled, fmt(data)])


# 正しい順序（1の位 → 10の位）
radix_pass(1, True)
a = fmt(data)
radix_pass(10, True)
assert fmt(data) == "{12, 17, 31, 35, 42, 47, 80, 85}"

# 順序を逆にした場合（10の位 → 1の位）
data = Array(INITIAL)
radix_pass(10, False)
radix_pass(1, False)
b = fmt(data)
assert a == "{80, 31, 42, 12, 85, 35, 17, 47}" and b == "{80, 31, 12, 42, 35, 85, 17, 47}"

choices = {
    "ア": ("{80, 31, 42, 12, 85, 35, 17, 47}", "{12, 17, 31, 35, 42, 47, 80, 85}"),
    "イ": ("{80, 31, 42, 12, 85, 35, 17, 47}", "{17, 12, 31, 35, 42, 47, 85, 80}"),
    "ウ": ("{80, 31, 42, 12, 85, 35, 17, 47}", "{80, 31, 12, 42, 35, 85, 17, 47}"),
    "エ": ("{80, 31, 12, 42, 35, 85, 47, 17}", "{80, 31, 12, 42, 35, 85, 17, 47}"),
    "オ": ("{80, 31, 12, 42, 35, 85, 47, 17}", "{12, 17, 31, 35, 42, 47, 80, 85}"),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["ウ"], ok
