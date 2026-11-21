# alg-0231：単方向リストの2要素ずつの入替え。a・b を入れて実行し，c と比べる（繰返しの上限で無限ループも検出）。
from pseudo import Array, report

UNDEF = None


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = UNDEF


def build(vals):
    head = UNDEF
    for v in reversed(vals):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_vals(head, limit=100):
    out, e = [], head
    while e is not UNDEF:
        out.append(e.val)
        e = e.next
        if len(out) > limit:
            raise RuntimeError("リストが循環している")
    return out


def swap_pairs(vals, a, b, max_iter=1000):
    g = {"listHead": build(vals)}
    prev = UNDEF
    first = g["listHead"]
    it = 0
    while (first is not UNDEF) and (first.next is not UNDEF):
        it += 1
        if it > max_iter:
            return "swapPairs の繰返しが終わらない"
        second = first.next
        first.next = second.next
        second.next = first
        if prev is UNDEF:
            g["listHead"] = second
        else:
            prev.next = a(first, second)
        prev = b(first, second)
        first = first.next
    return to_vals(g["listHead"])


def spec(vals):
    out = list(vals)
    for i in range(0, len(out) - 1, 2):
        out[i], out[i + 1] = out[i + 1], out[i]
    return out


EX = {
    "first": lambda f, s: f,
    "second": lambda f, s: s,
    "first.next": lambda f, s: f.next,
}
OPTIONS = {
    "ア": ("first", "first", [2, 1, 3, 5]),
    "イ": ("second", "second", [2, 4, 3, 5]),
    "ウ": ("second", "first", [2, 1, 4, 3, 5]),
    "エ": ("second", "first", [1, 4, 3, 5]),
    "オ": ("second", "first.next", "swapPairs の繰返しが終わらない"),
}
TESTS = [[1, 2, 3], [1, 2, 3, 4, 5], [1, 2, 3, 4], [1], [1, 2], [1, 2, 3, 4, 5, 6]]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    res = {}
    for t in TESTS:
        try:
            res[tuple(t)] = swap_pairs(t, EX[a], EX[b])
        except Exception as e:
            res[tuple(t)] = f"エラー：{e}"
    fits = all(res[tuple(t)] == spec(t) for t in TESTS)
    got = res[(1, 2, 3, 4, 5)]
    ok = fits and got == c
    notes[mark] = f"a={a}，b={b}：1〜5 → {got}，全テストで仕様どおり {fits}，選択肢 c {c}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
