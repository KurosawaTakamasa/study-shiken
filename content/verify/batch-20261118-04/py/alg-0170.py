# alg-0170：箱の数（切上げの除算）と最後の箱の個数
from pseudo import div, mod, report

def pack(n, k, a, b):
    boxes = a(n, k)
    last = b(n, k, boxes)
    return (boxes, last)

def spec(n, k):
    # 仕様どおりの答え（素朴にシミュレーション）：k 個ずつ詰め，残りを最後の箱へ
    boxes, rest, last = 0, n, 0
    while rest > 0:
        last = min(k, rest)
        rest -= last
        boxes += 1
    return (boxes, last)

A1 = lambda n, k: div(n, k) + 1
A2 = lambda n, k: div(n + k, k)
A3 = lambda n, k: div(n + k - 1, k)
B1 = lambda n, k, boxes: n - (boxes - 1) * k
B2 = lambda n, k, boxes: mod(n, k)
OPTIONS = {"ア": (A1, B1), "イ": (A1, B2), "ウ": (A2, B1), "エ": (A3, B2), "オ": (A3, B1)}

CASES = [(14, 4), (12, 4)] + [(n, k) for n in range(1, 21) for k in range(1, 8)]
assert spec(14, 4) == (4, 2) and spec(12, 4) == (3, 4)   # 問題文の例

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    fails = [((n, k), pack(n, k, a, b), spec(n, k)) for n, k in CASES if pack(n, k, a, b) != spec(n, k)]
    ok = not fails
    notes[mark] = "全ケース一致" if ok else f"不一致 {len(fails)} 件。例：(n,k)={fails[0][0]} で {fails[0][1]}（正しくは {fails[0][2]}）"
    if ok:
        correct.append(mark)
for m in notes: print(m, notes[m])
report(correct, notes)
