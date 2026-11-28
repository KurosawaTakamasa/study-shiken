"""
alg-0062（平方根の整数部分 isqrt）のトレース表を作るプログラム。
正解のイ「(r + 1) × (r + 1) ≦ n」を while の条件に入れ，n ＝ 10 と n ＝ 16 で動かして，
条件を調べるたびの r と (r + 1) × (r + 1) と判定を1行ずつ JSON の配列で出力する。
"""
import json


def isqrt(n, rows):
    r = 0
    while True:
        sq = (r + 1) * (r + 1)
        ok = sq <= n
        rows.append([str(n), str(r), str(sq), "成立" if ok else f"不成立 → {r} を返す"])
        if not ok:
            break
        r = r + 1
    return r


rows = []
assert isqrt(10, rows) == 3
assert isqrt(16, rows) == 4
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
