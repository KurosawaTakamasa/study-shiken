# alg-0112：安定な分割。a・b の各選択肢を入れて、例と境界（全部 x 未満、全部 x 以上、1個）で実行する。
from pseudo import Array, report

class LE:
    def __init__(self, v): self.val, self.next = v, None

def build(vals):
    head = None
    for i in range(vals.length, 0, -1):
        e = LE(vals[i]); e.next = head; head = e
    return head

def tolist(h, limit=50):
    r = []
    while h is not None:
        r.append(h.val); h = h.next
        if len(r) > limit: raise RuntimeError("リストが循環している（終わらない）")
    return r

def partition(head, x, a, b):
    env = {"sd": LE(0), "ld": LE(0)}
    env["s"], env["g"] = env["sd"], env["ld"]
    p = head
    while p is not None:
        if p.val < x:
            env["s"].next = p; env["s"] = p
        else:
            env["g"].next = p; env["g"] = p
        p = p.next
    a(env); b(env)
    return env["sd"].next

def set_(obj_key, attr, valf):
    def f(env):
        setattr(env[obj_key], attr, valf(env))
    return f

OPTIONS = {
    "ア": (set_("s", "next", lambda e: e["ld"].next), lambda e: e.__setitem__("g", None)),
    "イ": (set_("g", "next", lambda e: None), set_("s", "next", lambda e: e["ld"])),
    "ウ": (set_("g", "next", lambda e: None), set_("s", "next", lambda e: e["ld"].next)),
    "エ": (set_("s", "next", lambda e: None), set_("g", "next", lambda e: e["sd"].next)),
}
def exp(vals, x): return [v for v in vals if v < x] + [v for v in vals if v >= x]
CASES = [([6, 2, 8, 5, 1, 9, 3], 5), ([1, 2, 3], 5), ([7, 8, 9], 5), ([5], 5), ([4], 5), ([5, 1], 5), ([2, 9, 1, 3], 5)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [tolist(partition(build(Array(v)), x, a, b)) for v, x in CASES]
        e = [exp(v, x) for v, x in CASES]
        ok = got == e
        notes[mark] = f"結果 {got}（期待 {e}）"
    except Exception as ex:
        ok, notes[mark] = False, f"実行時エラー：{ex}"
    if ok: correct.append(mark)
report(correct, notes)
