"""
alg-0071（ビット演算の繰返し f）のトレース表を作るプログラム。
f(88) を動かし，繰返しごとの n，n − 1，n ∧ (n − 1) を7桁の2進数で，cnt とともに1行ずつ JSON の配列で出力する。
あわせて，f(n) が「2進数で表したときの 1 の個数」と一致すること（正解のア）を 1〜1999 で確かめる。
（前の修正で作ったこのファイルは選択肢の判定だけをしていたので，トレース表を出す形に書き直した）
"""
import json


def f(n, rows=None):
    cnt = 0
    while n != 0:
        m = n & (n - 1)  # 演算子 ∧（ビットごとの論理積）
        cnt = cnt + 1
        if rows is not None:
            rows.append([f"{cnt}回目", format(n, "07b"), format(n - 1, "07b"), format(m, "07b"), str(cnt)])
        n = m
    return cnt


rows = []
assert f(88, rows) == 3
assert all(f(n) == bin(n).count("1") for n in range(1, 2000))
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
