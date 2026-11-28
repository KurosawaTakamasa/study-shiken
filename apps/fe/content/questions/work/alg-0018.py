"""
alg-0018（同じ文字が連続する長さの最大値）のトレース表を作るプログラム。
正解エ（a：1）を入れた maxRun を maxRun("aabbbabbbba") で動かし，
繰返しの1回ごとに i，(i − 1) 文字目，i 文字目，run，best（処理後）を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def max_run(s):
    chars = Array(list(s))  # 文字列の「i 文字目」を1から数えるため Array にする
    best = 1
    run = 1
    out(["開始", "", chars[1], run, best])
    for i in range(2, chars.length + 1):
        if chars[i] == chars[i - 1]:
            run += 1
        else:
            run = 1  # a
        if run > best:
            best = run
        out([i, chars[i - 1], chars[i], run, best])
    return best


assert max_run("aabbbabbbba") == 4
