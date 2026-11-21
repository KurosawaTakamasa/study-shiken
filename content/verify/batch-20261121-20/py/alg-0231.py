# alg-0231：単方向リストの隣り合う2要素の入替え（参照の付替え）
# 「未定義」は None で表す。繰返しが終わらない場合を見分けるため、回数の上限を置く
from pseudo import Array, report


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = None


def build(vals):
    head = None
    for v in reversed(vals.to_list()):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_vals(head, limit=50):
    out, e = [], head
    while e is not None and len(out) < limit:
        out.append(e.val); e = e.next
    return out if e is None else out + ["…(循環)"]


def swap_pairs(head, a, b, max_iter=100):
    listHead = head
    prev = None
    first = listHead
    it = 0
    while first is not None and first.next is not None:
        it += 1
        if it > max_iter:
            return None, "繰返しが終わらない"
        second = first.next
        first.next = second.next
        second.next = first
        if prev is None:
            listHead = second
        else:
            prev.next = a(first, second)
        prev = b(first, second)
        first = first.next
    return listHead, None


A = {"first": lambda f, s: f, "second": lambda f, s: s}
B = {"first": lambda f, s: f, "second": lambda f, s: s, "first.next": lambda f, s: f.next}


def expected(vals):
    L = vals[:]
    for i in range(0, len(L) - 1, 2):
        L[i], L[i + 1] = L[i + 1], L[i]
    return L


TESTS = [[1, 2, 3, 4, 5], [1, 2, 3], [1, 2, 3, 4], [7], [1, 2]]
OPTIONS = {
    "ア": ("first", "first", "2，1，3，5"),
    "イ": ("second", "second", "2，4，3，5"),
    "ウ": ("second", "first.next", "swapPairs の繰返しが終わらない"),
    "エ": ("second", "first", "1，4，3，5"),
    "オ": ("second", "first", "2，1，4，3，5"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    results = []
    for t in TESTS:
        h, err = swap_pairs(build(Array(t)), A[a], B[b])
        results.append(err if err else to_vals(h))
    spec_ok = all(r == expected(t) for r, t in zip(results, TESTS))
    main_res = results[0]
    c_got = main_res if isinstance(main_res, str) else "，".join(map(str, main_res))
    ok = spec_ok and c_got == c
    notes[mark] = f"a={a}, b={b}：1〜5 の結果 {c_got}、ほかの入力 {results[1:]}、説明どおり={spec_ok}（選択肢 c={c}）"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
