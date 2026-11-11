"""
alg-0025 のトレース表を作るプログラム（作成役の確かめ用）。
関数 merge の空欄 a に正解「x[i] ≦ y[j]」を入れて，merge({2, 5, 8}, {1, 5, 6, 9}) を動かし，
最初の while の1回ごとに i・j・比べた値・追加した値・c を1行の JSON の配列で出力する。
"""
import json
from pseudo import Array

x = Array([2, 5, 8])
y = Array([1, 5, 6, 9])
c = Array()
i, j, n = 1, 1, 0
fmt = lambda a: "{" + ", ".join(str(v) for v in a) + "}"
while i <= x.length and j <= y.length:
    n += 1
    xi, yj, ii, jj = x[i], y[j], i, j
    if x[i] <= y[j]:  # 空欄 a の正解
        c.append(x[i]); added = f"x の {x[i]}"; i += 1
    else:
        c.append(y[j]); added = f"y の {y[j]}"; j += 1
    print(json.dumps([str(n), str(ii), str(jj), str(xi), str(yj), added, fmt(c)], ensure_ascii=False))
while i <= x.length:
    c.append(x[i]); i += 1
while j <= y.length:
    c.append(y[j]); j += 1
assert n == 6 and c.to_list() == [1, 2, 5, 5, 6, 8, 9]
