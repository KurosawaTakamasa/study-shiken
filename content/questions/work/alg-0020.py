"""
alg-0020（逆ポーランド記法の式の計算）のトレース表を作るプログラム。
calc({"3", "4", "+", "2", "×", "7", "5", "−", "−"}) を動かし，
tokens の1つごとに i，tokens[i]，取り出した y と x，処理後の st，st の要素数を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def calc(tokens):
    st = Array([])
    maxlen = 0
    for i in range(1, tokens.length + 1):
        t = tokens[i]
        if t in ("+", "−", "×"):
            y = st[st.length]
            st.remove_last()
            x = st[st.length]
            st.remove_last()
            if t == "+":
                st.append(x + y)
            elif t == "−":
                st.append(x - y)
            else:
                st.append(x * y)
            xs, ys = x, y
        else:
            st.append(int(t))
            xs, ys = "", ""
        maxlen = max(maxlen, st.length)
        out([i, t, ys, xs, show(st), st.length])
    return st[1], maxlen


assert calc(Array(["3", "4", "+", "2", "×", "7", "5", "−", "−"])) == (12, 3)
