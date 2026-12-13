"""
alg-0295（整列済みの単方向リストに，何個か先へ飛ぶ参照を加えた2段のリストでの探索）のトレース表を作るプログラム。
空欄 a に正解（p ← q）を入れて buildSkip(3) を動かした後，search(27) と search(33) を動かし，
cur が要素を参照するたびに，その要素の値と cnt を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ア）だけが a と c の両方で正しいことと，
誤りの選択肢の c がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


VALUES = [2, 5, 9, 14, 18, 23, 27, 31, 36, 40]


class Node:
    def __init__(self, val):
        self.val = val
        self.next = None
        self.skip = None


def make_list():
    nodes = [Node(v) for v in VALUES]
    for x, y in zip(nodes, nodes[1:]):
        x.next = y
    return nodes[0]


def build_skip(head, k, a="p ← q"):
    p = head
    q = head
    c = 0
    while q is not None:
        if c == k:
            p.skip = q
            p = q if a == "p ← q" else p.next
            c = 0
        q = q.next
        c = c + 1


def search(head, t, strict=False, trace=False):
    """strict=True は，飛ぶ条件の ≦ を < と取り違えたとき"""
    cur = head
    cnt = 1
    if trace:
        emit([f"search({t})", "最初", cur.val, cnt])
    while cur.skip is not None and (cur.skip.val < t if strict else cur.skip.val <= t):
        cur = cur.skip
        cnt = cnt + 1
        if trace:
            emit([f"search({t})", "skip", cur.val, cnt])
    while cur.next is not None and cur.next.val <= t:
        cur = cur.next
        cnt = cnt + 1
        if trace:
            emit([f"search({t})", "next", cur.val, cnt])
    return cnt


def run(a="p ← q", k=3, trace=False, **kw):
    head = make_list()
    build_skip(head, k, a)
    return f"{search(head, 27, trace=trace, **kw)}，{search(head, 33, trace=trace, **kw)}"


def skips(a, k=3):
    head = make_list()
    build_skip(head, k, a)
    out = []
    p = head
    while p is not None:
        if p.skip is not None:
            out.append((p.val, p.skip.val))
        p = p.next
    return out


# 問題文の決まり：1番目，k + 1 番目，2k + 1 番目，… の要素に，k 個先の要素の参照を設定する
assert skips("p ← q") == [(2, 14), (14, 27), (27, 40)]
assert skips("p ← p.next") == [(2, 14), (5, 27), (9, 40)]

CORRECT = run(trace=True)
assert CORRECT == "3，4"
CHOICES = {
    "ア": ("p ← q", "3，4"),
    "イ": ("p ← q", "4，5"),
    "ウ": ("p ← q", "5，4"),
    "エ": ("p ← p.next", "3，4"),
    "オ": ("p ← p.next", "5，6"),
}
assert [k for k, (a, c) in CHOICES.items() if a == "p ← q" and c == CORRECT] == ["ア"]
assert run(k=2) == CHOICES["イ"][1]          # skip を1つおき（2個先）に設定したと取り違えたとき
assert run(strict=True) == CHOICES["ウ"][1]
assert run(a="p ← p.next") == CHOICES["オ"][1]
assert len(set(CHOICES.values())) == 5
