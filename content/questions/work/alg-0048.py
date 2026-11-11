# alg-0048（コラッツの操作の回数）のトレース表を作る確かめのプログラム。
# n ← 6 から while の繰返しを動かし、1回ごとに「処理前の n・n mod 2・処理後の n・cnt」を
# 1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

n = 6
cnt = 0
while n > 1:
    before = n
    if mod(n, 2) == 0:
        n = div(n, 2)
    else:
        n = n * 3 + 1
    cnt = cnt + 1
    print(json.dumps([str(before), str(mod(before, 2)), str(n), str(cnt)], ensure_ascii=False))
assert cnt == 8  # 正解ウ
