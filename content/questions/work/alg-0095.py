"""
alg-0095（スタックの操作）のトレース表を作るプログラム。
手続 test を動かし，push・pop の操作ごとに，処理後の st と出力した値を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


st = Array([])
printed = []


def show():
    return "{" + ", ".join(str(v) for v in st) + "}"


def push(x):
    st.append(x)
    out([f"push({x})", show(), ""])


def pop():
    v = st[st.length]
    st.remove_last()
    printed.append(v)
    out(["pop()", show(), v])
    return v


def test():
    push(1)
    push(2)
    pop()
    push(3)
    push(4)
    pop()
    pop()
    push(5)


test()
assert printed == [2, 4, 3]
