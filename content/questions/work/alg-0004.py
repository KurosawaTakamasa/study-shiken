"""
alg-0004（リングバッファによるキュー）のトレース表を作るプログラム。
関数 enqueue の空欄 a に正解（(tail mod queueの要素数) + 1）を入れて手続 test を動かし、
操作の1回ごとに、キューの中の値（古い順）・head・tail・count を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod

queue = Array.of_length(5)
head = 1
tail = 1
count = 0


def contents():
    """キューに入っている値を、古い順に「10, 20」のような文字列にする（空なら「（空）」）"""
    values = []
    p = head
    for _ in range(count):
        values.append(str(queue[p]))
        p = mod(p, queue.length) + 1
    return ", ".join(values) if values else "（空）"


def emit(op):
    print(json.dumps([op, contents(), str(head), str(tail), str(count)], ensure_ascii=False))


def enqueue(value):
    global tail, count
    if count == queue.length:
        return False
    queue[tail] = value
    tail = mod(tail, queue.length) + 1  # a：(tail mod queueの要素数) + 1
    count = count + 1
    return True


def dequeue():
    global head, count
    value = None
    if count > 0:
        value = queue[head]
        head = mod(head, queue.length) + 1
        count = count - 1
    return value


emit("初期状態")
for v in (10, 20, 30, 40):
    enqueue(v)
    emit(f"enqueue({v})")
for _ in range(3):
    v = dequeue()
    emit(f"dequeue() → {v}")
for v in (50, 60, 70, 80):
    enqueue(v)
    emit(f"enqueue({v})")
v = dequeue()
emit(f"dequeue() → {v}")
alpha = dequeue()
emit(f"dequeue() → {alpha}（α）")
assert alpha == 50  # 正解エ：b は 50
