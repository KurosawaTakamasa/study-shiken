"""
alg-0132（ヒープからの最大値の取出し）のトレース表を作るプログラム。
関数 removeTop の空欄 a に正解（heap[c + 1] > heap[c]）を入れて、
heap が {90, 70, 80, 30, 60, 75, 20, 10, 25, 50} のときに removeTop() を2回呼び出し、
while の条件を調べるたびに、呼出し・i・選んだ子 c・比較・その時点の heap を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（ウ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


START = [90, 70, 80, 30, 60, 75, 20, 10, 25, 50]


def remove_top(heap, cond, label="", trace=False):
    """cond(heap, c) が空欄 a の条件（c + 1 ≦ n のときだけ評価する）"""
    top = heap[1]
    n = heap.length
    heap[1] = heap[n]
    heap.remove_last()
    n = n - 1
    i = 1
    if trace:
        emit([label, "－", "－", f"末尾の {heap[1]} を根へ移す", fmt(heap)])
    while 2 * i <= n:
        c = 2 * i
        if c + 1 <= n and cond(heap, c):
            c = c + 1
        if heap[i] >= heap[c]:
            if trace:
                emit([label, i, c, f"{heap[i]} ≧ {heap[c]} なので終了", fmt(heap)])
            break
        before_i, before_c = heap[i], heap[c]
        heap[i], heap[c] = heap[c], heap[i]
        if trace:
            emit([label, i, c, f"{before_i} < {before_c} なので交換", fmt(heap)])
        i = c
    else:
        if trace:
            emit([label, i, "－", f"2 × {i} > {n} なので終了", fmt(heap)])
    return top


GT = lambda h, c: h[c + 1] > h[c]
LT = lambda h, c: h[c + 1] < h[c]

heap = Array(START)
t1 = remove_top(heap, GT, "1回目", trace=True)
t2 = remove_top(heap, GT, "2回目", trace=True)
assert (t1, t2) == (90, 80)
assert heap == [75, 70, 50, 30, 60, 25, 20, 10]


def run(cond, times=2):
    h = Array(START)
    tops = [remove_top(h, cond) for _ in range(times)]
    return tops, h.to_list()


def is_max_heap(lst):
    return all(lst[(k // 2) - 1] >= lst[k - 1] for k in range(2, len(lst) + 1))


OPTIONS = {
    "ア": ("heap[c + 1] > heap[c]", [75, 70, 60, 50, 30, 25, 20, 10]),
    "イ": ("heap[c + 1] > heap[c]", [75, 70, 25, 30, 60, 50, 20, 10]),
    "ウ": ("heap[c + 1] > heap[c]", [75, 70, 50, 30, 60, 25, 20, 10]),
    "エ": ("heap[c + 1] < heap[c]", [50, 30, 80, 25, 60, 75, 20, 10]),
    "オ": ("heap[c + 1] < heap[c]", [75, 70, 50, 30, 60, 25, 20, 10]),
}
CONDS = {"heap[c + 1] > heap[c]": GT, "heap[c + 1] < heap[c]": LT}
ok = []
for k, (c, b) in OPTIONS.items():
    # a で、取り出すたびに最大値が返り、残りがヒープの条件を満たすか（全部取り出すまで）
    good_a = True
    h = Array(START)
    for _ in range(len(START)):
        rest_max = max(h.to_list())
        if remove_top(h, CONDS[c]) != rest_max or not is_max_heap(h.to_list()):
            good_a = False
            break
    if good_a and run(CONDS[c])[1] == b:
        ok.append(k)
assert ok == ["ウ"], ok
# 誤りの a で2回取り出したときの heap（選択肢エの b）
assert run(LT) == ([90, 70], [50, 30, 80, 25, 60, 75, 20, 10])
