# alg-0311：二つの昇順リストの共通部分。空欄 a・b・c に各選択肢を入れて実行する。
# 未定義は None で表す。未定義の .next を参照すると AttributeError（実行時エラー）になる。
from pseudo import report

class ListElement:
    def __init__(self, v):
        self.val, self.next = v, None

def build(vals):
    head = None
    for v in reversed(vals):
        e = ListElement(v); e.next = head; head = e
    return head

def to_list(h, limit=100):
    out = []
    while h is not None and len(out) < limit:
        out.append(h.val); h = h.next
    return out

def common(p, q, opt):
    head = tail = None
    a, b, c = opt
    while p is not None and q is not None:
        if p.val < q.val:
            if a == "p": p = p.next
            else: q = q.next
        elif p.val > q.val:
            q = q.next
        else:
            e = ListElement(p.val)
            if head is None:
                head = e
            else:
                if b == "e.next←tail": e.next = tail
                else: tail.next = e
            if c == "tail←e": tail = e
            elif c == "tail←e.next": tail = e.next
            else: tail = tail.next
            p = p.next; q = q.next
    return head

OPTIONS = {
    "ア": ("p", "e.next←tail", "tail←e"),
    "イ": ("p", "tail.next←e", "tail←e.next"),
    "ウ": ("p", "tail.next←e", "tail←e"),
    "エ": ("p", "tail.next←e", "tail←tail.next"),
    "オ": ("q", "tail.next←e", "tail←e"),
    "カ": ("q", "tail.next←e", "tail←tail.next"),
}
CASES = [([2, 5, 8, 11, 14], [5, 6, 11, 14, 20]),
         ([1, 3], [2, 4]), ([], [1]), ([1, 2, 3], [1, 2, 3]), ([7], [7]),
         ([1, 4, 9, 10], [2, 3, 4, 10, 12])]
correct, notes = [], {}
for m, opt in OPTIONS.items():
    try:
        got = [to_list(common(build(x), build(y), opt)) for x, y in CASES]
        exp = [sorted(set(x) & set(y)) for x, y in CASES]
        ok = got == exp
        notes[m] = f"結果 {got}（期待 {exp}）"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{type(e).__name__} {e}"
    if ok:
        correct.append(m)
report(correct, notes)
