# alg-0279 単方向リストの逆順：a〜c の並びを各選択肢で実行する。未定義の参照の .next はエラーとして扱う
from pseudo import report

class ListElement:
    def __init__(self, val): self.val, self.next = val, None

def build(vals):
    head = None
    for v in reversed(vals):
        e = ListElement(v); e.next = head; head = e
    return head

def to_list(h, limit=20):
    out = []
    while h is not None:
        out.append(h.val); h = h.next
        if len(out) > limit: return out + ["…（循環）"]
    return out

class Undefined(Exception): pass

def reverse(head, steps):
    env = {"prev": None, "cur": head, "nxt": None}
    def nn(x):
        if x is None: raise Undefined("未定義の参照のメンバ変数を使った")
        return x
    ops = {
        "prev←cur": lambda: env.__setitem__("prev", env["cur"]),
        "cur.next←prev": lambda: setattr(nn(env["cur"]), "next", env["prev"]),
        "nxt←cur.next": lambda: env.__setitem__("nxt", nn(env["cur"]).next),
    }
    guard = 0
    while env["cur"] is not None:
        for s in steps: ops[s]()
        env["cur"] = env["nxt"]
        guard += 1
        if guard > 50: raise RuntimeError("終わらない")
    return env["prev"]

P, C, N = "prev←cur", "cur.next←prev", "nxt←cur.next"
OPTIONS = {"ア": (P, C, N), "イ": (P, N, C), "ウ": (C, P, N), "エ": (C, N, P), "オ": (N, P, C), "カ": (N, C, P)}
CASES = [[1, 2, 3, 4], [1], [], [5, 6]]
correct, notes = [], {}
for mark, steps in OPTIONS.items():
    res = []
    ok = True
    for vals in CASES:
        try:
            got = to_list(reverse(build(vals), steps))
        except Exception as e:
            got = f"エラー：{e}"
        res.append(got)
        if got != list(reversed(vals)): ok = False
    notes[mark] = f"{list(zip(map(str, CASES), map(str, res)))}"
    if ok: correct.append(mark)
report(correct, notes)
