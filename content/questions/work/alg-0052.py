"""
alg-0052（ヒープへの要素の追加）のトレース表を作るプログラム。
heap ＝ {2, 5, 3, 8, 6, 4} に insert(1)，insert(7) の順に呼び出し、
while の条件を調べるたびの i・親の位置・親の値・heap の中身を、トレース表の1行ずつ JSON の配列で出力する。
（正解はオ：{1, 5, 2, 7, 6, 4, 3, 8}）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div

heap = Array([2, 5, 3, 8, 6, 4])


def show(a):
    return "{" + ", ".join(str(v) for v in a) + "}"


def insert(x):
    heap.append(x)
    i = heap.length
    while True:
        if i <= 1:
            # 注記どおり、i が 1 のときは heap[i ÷ 2 の商] を評価しない
            print(json.dumps([f"insert({x})", str(i), "－", "－", "i ＝ 1 で終了", show(heap)], ensure_ascii=False))
            break
        p = div(i, 2)
        if heap[p] > heap[i]:
            msg = f"{heap[p]} > {heap[i]} → 交換"
            tmp = heap[p]
            heap[p] = heap[i]
            heap[i] = tmp
            print(json.dumps([f"insert({x})", str(i), str(p), str(heap[i]), msg, show(heap)], ensure_ascii=False))
            i = p
        else:
            print(json.dumps([f"insert({x})", str(i), str(p), str(heap[p]), f"{heap[p]} > {heap[i]} ではない → 終了", show(heap)], ensure_ascii=False))
            break


insert(1)
insert(7)
print("結果", show(heap))
