# alg-0038：二つのスタックによるキュー。空欄 a（条件）と b（最後の moved）
from pseudo import Array, PseudoIndexError, report

def run(cond):
    g = {"inSt": Array([]), "outSt": Array([]), "moved": 0}
    out = []
    def enqueue(x):
        g["inSt"].append(x)
    def dequeue():
        inSt, outSt = g["inSt"], g["outSt"]
        if cond(inSt, outSt):
            while inSt.length > 0:
                outSt.append(inSt[inSt.length]); inSt.remove_last()
                g["moved"] += 1
        v = outSt[outSt.length]; outSt.remove_last()
        return v
    enqueue(1); enqueue(2); enqueue(3)
    out.append(dequeue())
    enqueue(4); enqueue(5)
    for _ in range(4):
        out.append(dequeue())
    return out, g["moved"]

A_NE = lambda i, o: i.length != 0
A_EMPTY = lambda i, o: o.length == 0
OPTIONS = {"ア": (A_NE, 5), "イ": (A_NE, 8), "ウ": (A_EMPTY, 5), "エ": (A_EMPTY, 8)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        out, moved = run(a)
        ok = out == [1, 2, 3, 4, 5] and moved == b
        notes[mark] = f"出力 {out}, moved={moved}, b={b}"
    except PseudoIndexError as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
