"""
alg-0008（スタックを使った括弧の対応チェック）のトレース表を作るプログラム。
関数 check の空欄 a に正解（stackの要素数 が 0 と等しい）を入れて check("[()]()") を動かし、
1文字ごとに、読んだ文字・処理・処理後の stack とその要素数を、トレース表の1行として JSON の配列で出力します。
最後の行は return の時点です。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def fmt(arr):
    return "{" + ", ".join(f'"{v}"' for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def pair(c):
    return "(" if c == ")" else "["


max_len = 0


def check(s):
    global max_len
    stack = Array([])
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目（文字列は1文字目から数える）
        if c == "(" or c == "[":
            stack.append(c)
            what = "追加"
        else:
            if stack.length == 0:
                return False
            if stack[stack.length] != pair(c):
                return False
            what = f'末尾 "{stack[stack.length]}" と対応→削除'
            stack.remove_last()
        max_len = max(max_len, stack.length)
        emit([i, c, what, fmt(stack), stack.length])
    result = stack.length == 0  # a
    emit(["終了", "－", f"stackの要素数 が 0 と等しい → {'true' if result else 'false'}", fmt(stack), stack.length])
    return result


assert check("[()]()") is True
assert max_len == 2  # 正解ウ：b は 2
