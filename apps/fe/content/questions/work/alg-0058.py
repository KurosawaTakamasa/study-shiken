"""
alg-0058（2進数の文字列の加算）のトレース表を作るプログラム。
addBinary を、正解（ア：carry ← s ÷ 2 の商）を入れて addBinary("1011", "0110") で動かし、
i ごとの x と y の桁・更新前の carry・s・r・更新後の carry を、トレース表の1行ずつ JSON の配列で出力する。
最後の行は、for の後で carry が1なので先頭に "1" を付けたところ。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

x, y = "1011", "0110"
r = ""
carry = 0
for i in range(len(x), 0, -1):
    before = carry
    s = int(x[i - 1]) + int(y[i - 1]) + carry  # x の i 文字目（Python の文字列は0から数えるので1を引く）
    r = str(mod(s, 2)) + r
    carry = div(s, 2)  # 正解
    print(json.dumps([str(i), x[i - 1], y[i - 1], str(before), str(s), f'"{r}"', str(carry)], ensure_ascii=False))
if carry == 1:
    r = "1" + r
    print(json.dumps(["for の後", "", "", "1", "", f'"{r}"', ""], ensure_ascii=False))
assert r == "10001"
