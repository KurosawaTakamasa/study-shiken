"""
alg-0012（2分探索木と前順の走査）のトレース表を作るプログラム。
手続 add で 50, 30, 70, 20, 40, 60, 80, 35 を順に追加してから order(1) を動かし、
order の呼出しのうち p が 0 でないもの（値を出力するもの）について、呼び出された順に
p・呼出しの深さ・val[p]・left[p]・right[p]・ここまでの出力を、トレース表の1行として JSON の配列で出力します。
（p が 0 の呼出しは、何も出力せずにすぐ戻るので、表から省きます）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

val = Array([])
left = Array([])
right = Array([])


def add(x):
    val.append(x)
    left.append(0)
    right.append(0)
    k = val.length
    if k == 1:
        return
    p = 1
    while True:
        if x < val[p]:
            if left[p] == 0:
                left[p] = k
                return
            p = left[p]
        else:
            if right[p] == 0:
                right[p] = k
                return
            p = right[p]


out = []


def order(p, depth=1):
    if p == 0:
        return
    out.append(val[p])
    print(json.dumps([str(p), str(depth), str(val[p]), str(left[p]), str(right[p]), ", ".join(str(v) for v in out)], ensure_ascii=False))
    order(left[p], depth + 1)
    order(right[p], depth + 1)


for x in (50, 30, 70, 20, 40, 60, 80, 35):
    add(x)
order(1)
assert out == [50, 30, 20, 40, 35, 70, 60, 80]  # 正解ウ
