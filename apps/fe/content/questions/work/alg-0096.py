"""
alg-0096（文字列から特定の文字を除く）のトレース表を作るプログラム。
正解エ（r ← r + (s の i 文字目の文字)）を入れた removeChar を removeChar("banana", "a") で動かし，
i ごとに，その文字，c と等しくないか，処理後の r を1行ずつ出力する。
（文字列の i 文字目は1から数えるので，Python の文字列の位置は i − 1 にする）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def remove_char(s, c):
    r = ""
    for i in range(1, len(s) + 1):
        ch = s[i - 1]  # s の i 文字目の文字
        keep = ch != c
        if keep:
            r = r + ch  # 空欄：末尾に付け加える
        out([i, ch, "はい" if keep else "いいえ", f'"{r}"'])
    return r


assert remove_char("banana", "a") == "bnn"
