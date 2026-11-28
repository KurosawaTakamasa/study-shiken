"""
alg-0080（各行の最大値）のトレース表を作るプログラム。
関数 rowMax の空欄に正解（エ：m[i, 1]）を入れて，解説の例 m ＝ {{9, 1}, {−5, −2}} で動かし，
mx の初期化・内側の繰返し・result への追加のそれぞれで，i・j・m[i, j]・mx・result を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D


def num(v):
    """負の数を，問題文と同じ全角のマイナス記号（−）で表した文字列にする"""
    return f"−{-v}" if v < 0 else str(v)


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2} の文字列にする"""
    return "{" + ", ".join(num(v) for v in arr) + "}"


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([num(v) if isinstance(v, int) else v for v in row], ensure_ascii=False))


def row_max(m):
    result = Array([])
    for i in range(1, m.rows + 1):
        mx = m[i, 1]  # 空欄：m[i, 1]
        emit([i, "（初期化）", m[i, 1], mx, fmt(result)])
        for j in range(2, m.cols + 1):
            if m[i, j] > mx:
                mx = m[i, j]
            emit([i, j, m[i, j], mx, fmt(result)])
        result.append(mx)
        emit([i, "（追加）", "－", mx, fmt(result)])
    return result


assert row_max(Array2D([[9, 1], [-5, -2]])) == [9, -2]
