"""
alg-0157（両端キューを使った区間の最大値〈スライディングウィンドウ〉）のトレース表を作るプログラム。
手続 windowMax の空欄 a に正解（dq[head] ≦ i − k）を入れて windowMax({4, 2, 12, 3, 8, 5, 1, 7}, 3) を動かし，
for の繰返しの1回ごとに，i・data[i]・末尾から取り除いた要素番号・両端キューの中身・出力した値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

DATA = [4, 2, 12, 3, 8, 5, 1, 7]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def window_max(data, k, cond, trace=False):
    """cond(front, i, k) が空欄 a の条件。戻り値は出力した値の並び（文字列）"""
    n = data.length
    dq = Array([0] * n)
    head = 1
    tail = 0
    out = []
    for i in range(1, n + 1):
        removed = []
        # and は，左側が偽なら右側を評価しない（問題文の注記どおり）
        while tail >= head and data[dq[tail]] <= data[i]:
            removed.append(dq[tail])
            tail -= 1
        tail += 1
        dq[tail] = i
        if cond(dq[head], i, k):
            head += 1
        shown = "－"
        if i >= k:
            out.append(data[dq[head]])
            shown = str(data[dq[head]])
        if trace:
            content = "，".join(str(dq[j]) for j in range(head, tail + 1))
            emit([i, data[i], "，".join(str(v) for v in removed) if removed else "なし", f"{head}", f"{tail}", content, shown])
    return " ".join(str(v) for v in out)


CONDS = {
    "dq[head] ≦ i − k": lambda f, i, k: f <= i - k,
    "dq[head] < i − k": lambda f, i, k: f < i - k,
    "dq[head] ≦ i − k + 1": lambda f, i, k: f <= i - k + 1,
}

assert window_max(Array(DATA), 3, CONDS["dq[head] ≦ i − k"], trace=True) == "12 12 12 8 8 7"

CHOICES = {
    "ア": ("dq[head] < i − k", "12 12 12 8 8 7"),
    "イ": ("dq[head] ≦ i − k + 1", "12 12 8 8 5 7"),
    "ウ": ("dq[head] ≦ i − k", "12 12 12 8 8 8"),
    "エ": ("dq[head] ≦ i − k", "12 12 12 8 8 7"),
    "オ": ("dq[head] < i − k", "12 12 12 12 8 8"),
}


def brute(data, k):
    return " ".join(str(max(data[i - k:i])) for i in range(k, len(data) + 1))


def ok(a, b):
    # 条件1：いろいろな配列と k で，各区間の最大値を正しく出力する
    for d in (DATA, [1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], [5, 1, 1, 1, 5, 1, 1], [2, 9, 2, 2, 2, 2, 9]):
        for k in range(1, len(d) + 1):
            try:
                if window_max(Array(d), k, CONDS[a]) != brute(d, k):
                    return False
            except IndexError:
                return False
    # 条件2：windowMax({4, 2, 12, 3, 8, 5, 1, 7}, 3) の出力が b
    return window_max(Array(DATA), 3, CONDS[a]) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
