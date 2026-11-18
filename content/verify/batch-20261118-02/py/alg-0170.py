# alg-0170：箱の数 boxes（a）と最後の箱の個数 last（b）
from pseudo import div, mod, report

def expected(n, k):
    boxes = -(-n // k)
    return boxes, n - (boxes - 1) * k

A = {"ceil": lambda n, k: div(n + k - 1, k), "plus1": lambda n, k: div(n, k) + 1, "nk": lambda n, k: div(n + k, k)}
B = {"rest": lambda n, k, bx: n - (bx - 1) * k, "mod": lambda n, k, bx: mod(n, k)}
OPTIONS = {"ア": ("ceil", "rest"), "イ": ("ceil", "mod"), "ウ": ("plus1", "rest"), "エ": ("plus1", "mod"), "オ": ("nk", "rest")}
CASES = [(14, 4), (12, 4), (1, 1), (1, 5), (5, 5), (7, 1), (9, 3), (10, 3)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = []
    for n, k in CASES:
        bx = A[a](n, k); last = B[b](n, k, bx)
        if (bx, last) != expected(n, k):
            bad.append(f"n={n},k={k}→({bx},{last}) 期待{expected(n, k)}")
    notes[mark] = "全ケース一致（14,4→4,2／12,4→3,4 を含む）" if not bad else "不一致：" + "; ".join(bad[:3])
    if not bad:
        correct.append(mark)
report(correct, notes)
