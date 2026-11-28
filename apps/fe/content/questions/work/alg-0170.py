"""
alg-0170（品物を箱に詰めるときの箱の数と，最後の箱に入る個数）のトレース表を作るプログラム。
空欄 a，b に正解（(n + k − 1) ÷ k の商，n − (boxes − 1) × k）を入れて pack を幾つかの引数で動かし，
呼出しごとに n・k・boxes・last をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，1個ずつ詰めていく方法と同じ結果になることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "(n + k − 1) ÷ k の商": lambda n, k: div(n + k - 1, k),
    "n ÷ k の商 + 1": lambda n, k: div(n, k) + 1,
    "(n + k) ÷ k の商": lambda n, k: div(n + k, k),
}
B = {
    "n − (boxes − 1) × k": lambda n, k, boxes: n - (boxes - 1) * k,
    "n mod k": lambda n, k, boxes: mod(n, k),
}


def pack(n, k, a, b):
    boxes = A[a](n, k)
    last = B[b](n, k, boxes)
    return boxes, last


def simulate(n, k):
    """1個ずつ箱に詰めていく（確かめ用の別の方法）"""
    boxes, last = 0, k
    for _ in range(n):
        if last == k:
            boxes += 1
            last = 0
        last += 1
    return boxes, last


for n, k in [(14, 4), (12, 4), (3, 4), (1, 1)]:
    boxes, last = pack(n, k, "(n + k − 1) ÷ k の商", "n − (boxes − 1) × k")
    emit([n, k, boxes, last])

CHOICES = {
    "ア": ("n ÷ k の商 + 1", "n − (boxes − 1) × k"),
    "イ": ("n ÷ k の商 + 1", "n mod k"),
    "ウ": ("(n + k) ÷ k の商", "n − (boxes − 1) × k"),
    "エ": ("(n + k − 1) ÷ k の商", "n mod k"),
    "オ": ("(n + k − 1) ÷ k の商", "n − (boxes − 1) × k"),
}
CASES = [(n, k) for n in range(1, 40) for k in range(1, 12)]


def ok(a, b):
    return all(pack(n, k, a, b) == simulate(n, k) for n, k in CASES)


assert [c for c, v in CHOICES.items() if ok(*v)] == ["オ"]
