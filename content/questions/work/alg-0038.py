# alg-0038（二つのスタックによるキュー）のトレース表を作る確かめのプログラム。
# 空欄 a に正解ウ（outStの要素数 が 0 と等しい）を入れて test() を動かし、
# 操作ごとの inSt・outSt・戻り値・moved を1行の JSON の配列で print する（enqueue は解説に合わせてまとめる）。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

inSt = Array([])
outSt = Array([])
moved = 0


def fmt(a: Array) -> str:
    return "{" + ", ".join(str(v) for v in a) + "}"


def enqueue(x: int) -> None:
    inSt.append(x)


def dequeue() -> int:
    global moved
    if outSt.length == 0:  # 空欄 a（正解）
        while inSt.length > 0:
            outSt.append(inSt[inSt.length])
            inSt.remove_last()
            moved += 1
    v = outSt[outSt.length]
    outSt.remove_last()
    return v


def row(op: str, ret: str) -> None:
    print(json.dumps([op, fmt(inSt), fmt(outSt), ret, str(moved)], ensure_ascii=False))


results = []
enqueue(1)
enqueue(2)
enqueue(3)
row("enqueue 1, 2, 3", "")
v = dequeue()
results.append(v)
row("dequeue", str(v))
enqueue(4)
enqueue(5)
row("enqueue 4, 5", "")
for _ in range(4):
    v = dequeue()
    results.append(v)
    row("dequeue", str(v))
assert results == [1, 2, 3, 4, 5] and moved == 5
