"""
alg-0036 のトレース表を作るプログラム（作成役の確かめ用）。
関数 unique の空欄に正解（a：seen[data[i]] が false と等しい，b：seen[data[i]] ← true）を入れて，
unique({3, 1, 3, 2, 1}) を動かし，繰返しの1回ごとの値を1行の JSON の配列で出力する。
"""
import json
from pseudo import Array

data = Array([3, 1, 3, 2, 1])
seen = Array.of_length(100, False)
out = Array()
fmt = lambda a: "{" + ", ".join(str(v) for v in a) + "}"
for i in range(1, data.length + 1):
    before = "true" if seen[data[i]] else "false"
    if seen[data[i]] == False:  # 空欄 a の正解
        out.append(data[i])
        seen[data[i]] = True  # 空欄 b の正解
        act = f"追加，seen[{data[i]}] ← true"
    else:
        act = "何もしない"
    print(json.dumps([str(i), str(data[i]), before, act, fmt(out)], ensure_ascii=False))
assert out.to_list() == [3, 1, 2]
