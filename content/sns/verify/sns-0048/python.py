"""
sns-0048 の検証：空でないリストの末尾に要素 x をつなぐ手続 append。
空欄に4つの選択肢の式を1つずつ入れて動かし、つないだ後のリストを head からたどって、
「元の並び + x」になっているかを、いくつかのリストで確かめる。
nxt は要素番号が 1 から始まるので、Python の list の先頭に番兵を置いて合わせる。
"""
import json

OPTIONS = [
    ("ア", "p ≠ 0", lambda p, nxt, x: p != 0),
    ("イ", "nxt[p] = 0", lambda p, nxt, x: nxt[p] == 0),
    ("ウ", "p ≠ x", lambda p, nxt, x: p != x),
    ("エ", "nxt[p] ≠ 0", lambda p, nxt, x: nxt[p] != 0),
]


def append(state, x, cond):
    head, nxt = state["head"], state["nxt"]
    p = head
    steps = 0
    while cond(p, nxt, x):
        steps += 1
        if steps > 1000:
            raise RuntimeError("止まらない")
        p = nxt[p]
        if p < 1 or p >= len(nxt):
            raise IndexError("範囲の外")
    if p < 1:
        raise IndexError("範囲の外")
    nxt[p] = x
    nxt[x] = 0


def walk(state):
    res, p, n = [], state["head"], 0
    while p != 0 and n < 100:
        res.append(p); p = state["nxt"][p]; n += 1
    return res


def make(order, size, x):
    nxt = [None] + [0] * size
    for a, b in zip(order, order[1:]):
        nxt[a] = b
    nxt[order[-1]] = 0
    return {"head": order[0], "nxt": nxt}, order + [x]


cases = [([1], 2), ([1, 2], 3), ([3, 1, 2], 4), ([5, 2, 4, 1], 3), ([2], 1), ([1, 2, 3, 4, 5], 6)]

options, ok = [], []
for ch, text, cond in OPTIONS:
    m = True
    for order, x in cases:
        state, expect = make(order, 8, x)
        try:
            append(state, x, cond)
            if walk(state) != expect:
                m = False; break
        except Exception:
            m = False; break
    options.append({"choice": ch, "text": text, "matches": m})
    if m:
        ok.append((ch, text))

print(json.dumps({
    "questionId": "sns-0048",
    "language": "python",
    "computed": ok[0][1] if len(ok) == 1 else "",
    "answer": ok[0][0] if len(ok) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
