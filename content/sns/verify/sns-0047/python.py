"""
sns-0047 の検証：最小値を覚えておく補助スタック mn。
空欄に4つの選択肢の式を1つずつ入れ、いろいろな push / pop の並びで動かして、
「st が空でない間、mn の末尾が常に st の最小値」になるかを確かめる。
"""
import json
import random

OPTIONS = [
    ("ア", "x < mn[mnの要素数]", lambda x, st, mn: x < mn[-1]),
    ("イ", "x ≧ mn[mnの要素数]", lambda x, st, mn: x >= mn[-1]),
    ("ウ", "x ≦ mn[mnの要素数]", lambda x, st, mn: x <= mn[-1]),
    ("エ", "x ≦ st[stの要素数]", lambda x, st, mn: x <= st[-1]),
]


def run(ops, cond):
    st, mn = [], []

    def push(x):
        st.append(x)
        # or は左が真なら右を計算しない（mn が空なら右は見ない）
        if len(mn) == 0 or cond(x, st, mn):
            mn.append(x)

    def pop():
        if st[-1] == mn[-1]:
            mn.pop()
        st.pop()

    for op in ops:
        if op == "pop":
            pop()
        else:
            push(op)
        if st and (not mn or mn[-1] != min(st)):
            return False
    return True


fixed = [
    [3, 5, 1, "pop", "pop"],
    [2, 2, "pop"],
    [1, 1, 1, "pop", "pop"],
    [5, 4, 3, 2, 1, "pop", "pop", "pop"],
    [1, 2, 3, 4, "pop", "pop"],
    [4, 6, 5, "pop", 3, "pop", "pop"],
    [7],
]
rnd = random.Random(1)
for _ in range(500):
    ops, size = [], 0
    for _ in range(12):
        if size > 0 and rnd.random() < 0.4:
            ops.append("pop"); size -= 1
        else:
            ops.append(rnd.randint(0, 4)); size += 1
    fixed.append(ops)

options, ok = [], []
for ch, text, cond in OPTIONS:
    m = True
    for ops in fixed:
        try:
            if not run(ops, cond):
                m = False; break
        except Exception:
            m = False; break
    options.append({"choice": ch, "text": text, "matches": m})
    if m:
        ok.append((ch, text))

print(json.dumps({
    "questionId": "sns-0047",
    "language": "python",
    "computed": ok[0][1] if len(ok) == 1 else "",
    "answer": ok[0][0] if len(ok) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
