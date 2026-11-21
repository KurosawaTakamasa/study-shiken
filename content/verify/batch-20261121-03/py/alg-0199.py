# alg-0199：単方向リストの回転 rotate。空欄 a〜c を入れて実行し，「末尾を外して先頭に置く」を k 回行った結果と比べる
from pseudo import report


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = None   # 未定義


def build(vals):
    nodes = [ListElement(v) for v in vals]
    for x, y in zip(nodes, nodes[1:]):
        x.next = y
    return nodes[0]


def to_list(head, limit=100):
    res = []
    p = head
    while p is not None:
        res.append(p.val)
        p = p.next
        if len(res) > limit:
            raise RuntimeError("環が切り離されていない")
    return res


def mod(a, b):
    # IPA の mod（a = b × 商 + 余り）。ここでは a ≧ 0 なので Python の % と同じ
    from pseudo import mod as m
    return m(a, b)


def rotate(head, k, a, bc):
    tail = head
    p = head
    st = {"newHead": None, "p": None}
    length = 1
    while tail.next is not None:
        tail = tail.next
        length += 1
    tail.next = head
    for i in range(1, a(length, k) + 1):
        p = p.next
    st["p"] = p
    for stmt in bc:
        stmt(st)
    return st["newHead"]


def new_head(st):
    nx = st["p"].next
    if nx is None:
        raise RuntimeError("p.next が未定義（newHead が未定義になる）")
    st["newHead"] = nx


def cut(st):
    st["p"].next = None


def reference(vals, k):
    v = list(vals)
    for _ in range(k):
        v = [v[-1]] + v[:-1]
    return v


A = {
    "len − (k mod len)": lambda n, k: n - mod(k, n),
    "len − (k mod len) − 1": lambda n, k: n - mod(k, n) - 1,
    "len − k − 1": lambda n, k: n - k - 1,
    "(k mod len) − 1": lambda n, k: mod(k, n) - 1,
}
OPTIONS = {
    "ア": ("len − (k mod len)", [new_head, cut], [5, 1, 2, 3, 4]),
    "イ": ("len − (k mod len) − 1", [cut, new_head], [4, 5, 1, 2, 3]),
    "ウ": ("len − (k mod len) − 1", [new_head, cut], [4, 5, 1, 2, 3]),
    "エ": ("len − k − 1", [new_head, cut], [2, 3, 4, 5, 1]),
    "オ": ("(k mod len) − 1", [new_head, cut], [3, 4, 5, 1, 2]),
}
CASES = [(list(range(1, n + 1)), k) for n in range(1, 7) for k in range(0, 15)]
assert reference([1, 2, 3, 4, 5], 7) == [4, 5, 1, 2, 3]
correct, notes = [], {}
for mark, (a, bc, d) in OPTIONS.items():
    bad = []
    for vals, k in CASES:
        try:
            got = to_list(rotate(build(vals), k, A[a], bc))
        except Exception as e:
            got = f"エラー {e}"
        if got != reference(vals, k):
            bad.append((len(vals), k, got))
    try:
        ex = to_list(rotate(build([1, 2, 3, 4, 5]), 7, A[a], bc))
    except Exception as e:
        ex = f"エラー {e}"
    ok = not bad and ex == d
    notes[mark] = f"rotate(1〜5, 7) の結果 {ex}，d={d}，合わない入力 {len(bad)} 件 例 {bad[:2]}"
    if ok:
        correct.append(mark)
report(correct, notes)
