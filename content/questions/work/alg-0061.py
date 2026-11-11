"""
alg-0061（値を範囲内に収める clamp）のトレース表を作るプログラム。
正解のア max(lo, min(x, hi)) を入れた clamp を，解説の例（lo ＝ 0，hi ＝ 5，x ＝ −3，3，9）で動かし，
内側の min(x, hi) と戻り値を1行ずつ JSON の配列で出力する（check_trace.py がトレース表と照合する）。
"""
import json


def num(v):
    """負の数は問題文に合わせて全角のマイナス（−）で表す"""
    return str(v).replace("-", "−")


def clamp(x, lo, hi, rows):
    inner = min(x, hi)  # 内側の min(x, hi)：hi を超えないように抑える
    r = max(lo, inner)  # 外側の max：lo を下回らないように抑える
    rows.append([num(x), num(lo), num(hi), num(inner), num(r)])
    return r


rows = []
for x in (-3, 3, 9):
    clamp(x, 0, 5, rows)
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
