"""
alg-0066（繰返しの途中での終了）のトレース表を作るプログラム。
問題のプログラムをそのまま動かし，i ごとの s と，s > 20 の判定を1行ずつ JSON の配列で出力する。
出力が正解のオ "6,21" になることも確かめる。
"""
import json

rows = []
s = 0
i = 1
while i <= 10:  # for (i を 1 から 10 まで) を，終了時の i が残るように while で書く
    s = s + i
    if s > 20:
        rows.append([str(i), str(s), "成立 → 終了"])
        break
    rows.append([str(i), str(s), ""])
    i = i + 1
assert f"{i},{s}" == "6,21"
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
