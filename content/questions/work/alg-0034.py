"""
alg-0034 のトレース表を作るプログラム（作成役の確かめ用）。
手続 main を動かし，main の文ごとの計算と x の値を1行の JSON の配列で出力する。
"""
import json


def f(a):
    return a * 2 + 1


def g(a):
    return f(a) - 3


x = 2
print(json.dumps(["初期値", "－", str(x)], ensure_ascii=False))
x = f(x)
print(json.dumps(["x ← f(x)", "2 × 2 + 1", str(x)], ensure_ascii=False))
inner = f(x)
x = g(x)
print(json.dumps(["x ← g(x)", f"f(5) − 3 ＝ {inner} − 3", str(x)], ensure_ascii=False))
x = f(x)
print(json.dumps(["x ← f(x)", "8 × 2 + 1", str(x)], ensure_ascii=False))
assert x == 17
