"""
alg-0109（単方向リストの末尾から数えて k 番目の要素）のトレース表を作るプログラム。
リスト 3 → 8 → 5 → 1 → 9 に対して fromTail(2) を動かし，front と back を1回動かすごとに，
段階・front が指す要素の値・back が指す要素の値を出力する。
あわせて，解答群のすべての組合せを試し，正解の組合せだけが仕様どおりに動くことを確かめる（print はしない）。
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


def build(values):
    head = None
    for v in reversed(values):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def v(e):
    return "未定義" if e is None else e.val


def from_tail(head, k, a_kind, b_kind, trace=False):
    """a_kind: 'k' / 'k-1' / 'k+1'，b_kind: 'front' / 'front.next'"""
    front = head
    back = head
    upper = {"k": k, "k-1": k - 1, "k+1": k + 1}[a_kind]
    for i in range(1, upper + 1):
        if front is None:
            return None
        front = front.next
        if trace:
            out(["front を進める（i ＝ " + str(i) + "）", v(front), v(back)])
    step = 0
    while (front is not None) if b_kind == "front" else (front.next is not None):
        front = front.next
        back = back.next
        step += 1
        if trace:
            out(["両方を進める（" + str(step) + "回目）", v(front), v(back)])
    return back


# トレース（正解の組合せ）
r = from_tail(build([3, 8, 5, 1, 9]), 2, "k", "front", trace=True)
assert r.val == 1

# 正解の組合せだけが仕様どおりか（いろいろなリストと k で確かめる）
choices = {"ウ": ("k", "front"), "ア": ("k", "front.next"), "イ": ("k-1", "front"), "エ": ("k+1", "front")}


def expected(values, k):
    return values[len(values) - k] if k <= len(values) else None


ok = []
for sym, (a, b) in choices.items():
    good = True
    for values in ([3, 8, 5, 1, 9], [7], [4, 6], [1, 2, 3, 4, 5, 6]):
        for k in range(1, len(values) + 2):
            try:
                res = from_tail(build(values), k, a, b)
                got = None if res is None else res.val
            except AttributeError:
                got = "error"
            if got != expected(values, k):
                good = False
    if good:
        ok.append(sym)
assert ok == ["ウ"], ok
