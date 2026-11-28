"""
alg-0158（キューを使ったラウンドロビン方式の処理の順番）のトレース表を作るプログラム。
関数 roundRobin の空欄 a に正解（min(q, rest[p])）を入れて roundRobin({5, 2, 7, 3}, 2) を動かし，
while の繰返しの1回ごとに，取り出したジョブ p・run・time・rest[p]・処理後のキュー・fin への記録を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

NEED = [5, 2, 7, 3]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(values):
    return "{" + ", ".join(str(v) for v in values) + "}"


def round_robin(need, q, run_of, trace=False):
    """run_of(q, rest) が空欄 a の式。戻り値は fin"""
    n = need.length
    rest = Array([0] * n)
    fin = Array([0] * n)
    queue = Array([])
    time = 0
    for i in range(1, n + 1):
        rest[i] = need[i]
        queue.append(i)
    while queue.length > 0:
        p = queue[1]
        queue.remove_first()
        run = run_of(q, rest[p])
        time += run
        rest[p] -= run
        if rest[p] > 0:
            queue.append(p)
            note = "末尾に戻す"
        else:
            fin[p] = time
            note = f"fin[{p}] ← {time}"
        if trace:
            emit([p, run, time, rest[p], fmt(queue) if queue.length > 0 else "{}（空）", note])
    return fin


RUNS = {
    "min(q, rest[p])": lambda q, r: min(q, r),
    "q": lambda q, r: q,
    "max(q, rest[p])": lambda q, r: max(q, r),
}

assert round_robin(Array(NEED), 2, RUNS["min(q, rest[p])"], trace=True) == [14, 4, 17, 13]

CHOICES = {
    "ア": ("min(q, rest[p])", "{14, 4, 17, 13}"),
    "イ": ("q", "{16, 4, 20, 14}"),
    "ウ": ("max(q, rest[p])", "{5, 7, 14, 17}"),
    "エ": ("min(q, rest[p])", "{13, 2, 16, 12}"),
    "オ": ("q", "{14, 4, 17, 13}"),
}


def simulate(need, q):
    """1単位時間ずつ数えて，ラウンドロビンの終了時刻を求める（確かめ用の別の方法）"""
    rest = list(need)
    fin = [0] * len(need)
    order = list(range(len(need)))
    t = 0
    while order:
        p = order.pop(0)
        for _ in range(q):
            if rest[p] == 0:
                break
            rest[p] -= 1
            t += 1
        if rest[p] > 0:
            order.append(p)
        else:
            fin[p] = t
    return fin


def ok(a, b):
    # 条件1：いろいろなジョブと q で，終了時刻が1単位時間ずつ数えた結果と一致する
    for need in (NEED, [1, 1, 1], [4, 4], [3, 6, 2, 5, 1], [10]):
        for q in (1, 2, 3, 4):
            if round_robin(Array(need), q, RUNS[a]).to_list() != simulate(need, q):
                return False
    # 条件2：roundRobin({5, 2, 7, 3}, 2) の戻り値が b
    return fmt(round_robin(Array(NEED), 2, RUNS[a])) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
