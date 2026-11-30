"""
alg-0263（値の昇順に並んだ単方向リストから，2個以上現れる値の要素を全て取り除く）のトレース表を作るプログラム。
空欄 a，b に正解（prev.next ← cur，prev ← cur）を入れて，
リスト 1 → 2 → 2 → 3 → 4 → 4 → 4 → 5 について関数 removeDup を動かし，
外側の while の繰返しの1回ごとに，調べた cur の値・重複か・その回を終えた後の prev と cur の値・
ダミーの要素からたどったリストを，トレース表の1行として出力します。
あわせて，いろいろなリストで正しい結果になること，誤りの選択肢の値がよくある間違いから来ることを
assert で確かめます（print はしません）。
"""
import json
import random
from collections import Counter


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, v):
        self.val = v
        self.next = None


def build(values):
    head = None
    for v in reversed(values):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_list(e, limit=50):
    out = []
    while e is not None and len(out) < limit:
        out.append(e.val)
        e = e.next
    return out


def nm(e):
    return "未定義" if e is None else ("ダミー" if e.val == 0 else e.val)


def remove_dup(head, a="prev.next ← cur", b="prev ← cur", trace=False):
    dummy = ListElement(0)
    dummy.next = head
    prev = dummy
    cur = head
    while cur is not None:
        seen = cur.val
        dup = cur.next is not None and cur.next.val == cur.val
        if dup:
            v = cur.val
            while cur is not None and cur.val == v:
                cur = cur.next
            if a == "prev.next ← cur":
                prev.next = cur
            else:  # prev ← cur
                prev = cur
        else:
            if b == "prev ← cur":
                prev = cur
            else:  # prev.next ← cur
                prev.next = cur
            cur = cur.next
        if trace:
            emit([seen, "○" if dup else "", nm(prev), nm(cur), " → ".join(map(str, to_list(dummy.next)))])
    return dummy.next


def expected(values):
    c = Counter(values)
    return [v for v in values if c[v] == 1]


DATA = [1, 2, 2, 3, 4, 4, 4, 5]
assert to_list(remove_dup(build(DATA), trace=True)) == [1, 3, 5] == expected(DATA)

random.seed(263)
for _ in range(500):
    vals = sorted(random.randint(1, 6) for _ in range(random.randint(0, 9)))
    assert to_list(remove_dup(build(vals))) == expected(vals), vals


def fmt(xs):
    return "，".join(map(str, xs))


CHOICES = {
    "ア": ("prev.next ← cur", "prev ← cur", "1，3，5"),
    "イ": ("prev.next ← cur", "prev ← cur", "1，2，3，4，5"),
    "ウ": ("prev.next ← cur", "prev.next ← cur", "5"),
    "エ": ("prev ← cur", "prev ← cur", "1，2，2，3，4，4，4，5"),
    "オ": ("prev ← cur", "prev ← cur", "1，3，5"),
}


def run(a, b):
    return fmt(to_list(remove_dup(build(DATA), a, b)))


# イ：重複した値を1個ずつ残した結果（重複の除去と取り違えた）
assert CHOICES["イ"][2] == fmt(sorted(set(DATA)))
# ウ：b で prev を進めないと，prev がダミーのままで，最後に残った 5 だけがつながる
assert run("prev.next ← cur", "prev.next ← cur") == CHOICES["ウ"][2]
# エ：a で prev を進めるだけでは，重複した要素をリストから外せない
assert run("prev ← cur", "prev ← cur") == CHOICES["エ"][2]
# オ：c は正しいが，a を prev ← cur にしたプログラムでは重複した要素が外れない（例でも元のまま）
assert CHOICES["オ"][2] == fmt(expected(DATA)) and run("prev ← cur", "prev ← cur") != CHOICES["オ"][2]
good = [k for k, (a, b, c) in CHOICES.items() if run(a, b) == c and all(
    to_list(remove_dup(build(v), a, b)) == expected(v) for v in [DATA, [1, 1], [2, 3, 3], [1, 2, 3], [4, 4, 5, 5, 6]])]
assert good == ["ア"], good
