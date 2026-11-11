"""
alg-0033 のトレース表を作るプログラム（作成役の確かめ用）。
手続 printTime の空欄に正解（a：(sec mod 3600) ÷ 60 の商，b：sec mod 60）を入れて，
printTime(3725) を動かしたときの，式ごとの値を1行の JSON の配列で出力する。
"""
import json
from pseudo import div, mod

sec = 3725
h = div(sec, 3600)
print(json.dumps(["h ← sec ÷ 3600 の商", "3725 ÷ 3600 の商", str(h)], ensure_ascii=False))
r = mod(sec, 3600)
m = div(r, 60)  # 空欄 a の正解
print(json.dumps(["m ← (sec mod 3600) ÷ 60 の商", f"{r} ÷ 60 の商", str(m)], ensure_ascii=False))
s = mod(sec, 60)  # 空欄 b の正解
print(json.dumps(["s ← sec mod 60", "3725 mod 60", str(s)], ensure_ascii=False))
assert (h, m, s) == (1, 2, 5)
