"""
alg-0029 のトレース表を作るプログラム（作成役の確かめ用）。
代入文を上から順に実行し，1文ごとの a と b の値を1行の JSON の配列で出力する。
"""
import json

a = 5
b = 8
print(json.dumps(["初期値", str(a), str(b)], ensure_ascii=False))
a = a + b
print(json.dumps(["a ← a + b", str(a), str(b)], ensure_ascii=False))
b = a - b
print(json.dumps(["b ← a − b", str(a), str(b)], ensure_ascii=False))
a = a - b
print(json.dumps(["a ← a − b", str(a), str(b)], ensure_ascii=False))
assert f"{a},{b}" == "8,5"
