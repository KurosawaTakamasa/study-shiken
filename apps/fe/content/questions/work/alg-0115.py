"""
alg-0115（2つの参照を使った単方向リストの循環の検出）のトレース表を作るプログラム。
値が 10, 20, …, 80 の8個の要素を順につなぎ，80 の要素の next が 30 の要素を指すリストに対して
loopLength(listHead) を動かし，slow と fast を進めた1回ごと，および循環の長さを数える繰返しの1回ごとに，
段階・slow が指す要素の値・fast が指す要素の値・n を出力する。
あわせて，解答群のうち正解だけが実行結果と一致することを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, x):
        self.val = x
        self.next = None


def build(values, back_to):
    """values を順につなぎ，末尾の next を back_to 番目（1から）の要素にする。back_to が 0 なら循環なし"""
    elems = [ListElement(v) for v in values]
    for a, b in zip(elems, elems[1:]):
        a.next = b
    if back_to:
        elems[-1].next = elems[back_to - 1]
    return elems[0]


def loop_length(head, trace=False):
    meet_val = None
    slow = head
    fast = head
    step = 0
    while fast is not None:
        if fast.next is None:
            return 0, None
        slow = slow.next
        fast = fast.next.next
        step += 1
        if trace:
            out(["進める（" + str(step) + "回目）", slow.val, fast.val, "−"])
        if slow is fast:
            meet_val = slow.val
            n = 1
            fast = fast.next
            if trace:
                out(["数え始め", slow.val, fast.val, n])
            while fast is not slow:
                fast = fast.next
                n = n + 1
                if trace:
                    out(["数える", slow.val, fast.val, n])
            return n, meet_val
        if fast is None:
            break
    return 0, None


n, meet = loop_length(build([10, 20, 30, 40, 50, 60, 70, 80], 3), trace=True)
assert (n, meet) == (6, 70), (n, meet)

# 循環の長さが正しく求まることを，いろいろな形のリストで確かめる
for length in range(1, 9):
    for back in range(0, length + 1):
        r, _ = loop_length(build(list(range(1, length + 1)), back))
        assert r == (0 if back == 0 else length - back + 1), (length, back, r)

choices = {"イ": (70, 6), "オ": (70, 8), "エ": (30, 6), "ウ": (60, 6), "ア": (70, 7)}
assert [s for s, c in choices.items() if c == (meet, n)] == ["イ"]
