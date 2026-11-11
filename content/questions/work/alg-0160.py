"""
alg-0160（ラウンドロビン方式によるタスクの処理）のトレース表を作るプログラム。
関数 roundRobin を roundRobin({5, 2, 7, 3}, 3) として動かし、while の繰返しの1回ごとに、
取り出したタスク t・run・time・need[t]（処理後）・queue（処理後）・finish を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群のうち正解（ウ）だけが条件（戻り値と繰返しの回数の両方が一致）を満たすことを確かめます（print しない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def show(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def round_robin(need, q, emit=None):
    n = need.length
    finish = Array.of_length(n, 0)
    queue = Array([])
    time = 0
    loops = 0
    for t in range(1, n + 1):
        queue.append(t)
    while queue.length > 0:
        loops += 1
        t = queue[1]
        queue.remove_first()
        if need[t] > q:
            run = q
        else:
            run = need[t]
        time = time + run
        need[t] = need[t] - run
        if need[t] > 0:
            queue.append(t)
        else:
            finish[t] = time
        if emit:
            emit([str(loops), str(t), str(run), str(time), str(need[t]), show(queue), show(finish)])
    return finish, loops


round_robin(Array([5, 2, 7, 3]), 3, emit=lambda row: print(json.dumps(row, ensure_ascii=False)))

finish, loops = round_robin(Array([5, 2, 7, 3]), 3)
CHOICES = {
    "ア": ([5, 7, 14, 17], 4),
    "イ": ([13, 5, 17, 11], 6),
    "ウ": ([13, 5, 17, 11], 7),
    "エ": ([13, 5, 17, 11], 8),
    "オ": ([11, 5, 17, 13], 7),
}
ok = [c for c, (f, l) in CHOICES.items() if finish == f and loops == l]
assert ok == ["ウ"], ok
