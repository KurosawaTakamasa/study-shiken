# alg-0263：昇順の単方向リストから重複する値の要素を全て取り除く removeDup
from pseudo import Array, report


class ListElement:
    def __init__(self, v):
        self.val = v
        self.next = None  # 未定義


def build(vals):
    head = None
    for v in reversed(vals):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_list(h):
    out = Array()
    while h is not None:
        out.append(h.val)
        h = h.next
    return out.to_list()


class St:
    pass


def remove_dup(head, a, b):
    st = St()
    st.dummy = ListElement(0)
    st.prev = st.dummy
    st.cur = head
    st.dummy.next = head
    while st.cur is not None:
        if st.cur.next is not None and st.cur.next.val == st.cur.val:
            v = st.cur.val
            while st.cur is not None and st.cur.val == v:
                st.cur = st.cur.next
            a(st)
        else:
            b(st)
            st.cur = st.cur.next
    return st.dummy.next


def ref(vals):
    return [v for v in vals if vals.count(v) == 1]


def set_prev_next(st):
    st.prev.next = st.cur


def set_prev(st):
    st.prev = st.cur


OPTIONS = {
    "ア": (set_prev_next, set_prev, [1, 3, 5]),
    "イ": (set_prev_next, set_prev, [1, 2, 3, 4, 5]),
    "ウ": (set_prev_next, set_prev_next, [5]),
    "エ": (set_prev, set_prev, [1, 2, 2, 3, 4, 4, 4, 5]),
    "オ": (set_prev, set_prev, [1, 3, 5]),
}
MAIN = [1, 2, 2, 3, 4, 4, 4, 5]
CASES = [MAIN, [1, 1], [1], [1, 1, 2, 2], [1, 2, 3], [1, 1, 2, 3, 3], [1, 2, 2]]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = [to_list(remove_dup(build(x), a, b)) for x in CASES]
        exp = [ref(x) for x in CASES]
        good = got == exp
        ok = good and got[0] == c
        notes[mark] = f"a・b が仕様どおり：{good}、本問のリスト → {got[0]}（選択肢の c {c}）、全ケース {got}"
    except Exception as ex:
        ok, notes[mark] = False, f"実行時エラー：{ex}"
    if ok:
        correct.append(mark)
report(correct, notes)
