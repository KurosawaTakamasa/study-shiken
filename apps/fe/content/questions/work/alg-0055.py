"""
alg-0055（シーザー暗号）のトレース表を作るプログラム。
encrypt("ZOO", 3) を動かし、1文字ごとの code の値・ずらした値・置き換えた文字・r を、
トレース表の1行ずつ JSON の配列で出力する。続けて、正解（ウ：a ＝ (x − k + 26) mod 26）を入れた
decrypt で元に戻ることも確かめる（こちらは表には載せない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def code(c):
    return ord(c) - ord("A")


def char(v):
    return chr(ord("A") + v)


def encrypt(s, k):
    r = ""
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目（Python の文字列は0から数えるので1を引く）
        v = mod(code(c) + k, 26)
        r = r + char(v)
        print(json.dumps([str(i), c, str(code(c)), str(v), char(v), f'"{r}"'], ensure_ascii=False))
    return r


def decrypt(s, k):
    r = ""
    for i in range(1, len(s) + 1):
        x = code(s[i - 1])
        r = r + char(mod(x - k + 26, 26))  # 正解：a
    return r


e = encrypt("ZOO", 3)
assert decrypt(e, 3) == "ZOO"
print("戻り値", e)
