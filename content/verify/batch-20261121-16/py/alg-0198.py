# alg-0198：単語の単位で折り返したときの行数。空欄 a に各選択肢を入れ，規則どおりの参照実装と多くの入力で比べ，
# さらに countLines({3, 2, 6, 5, 3, 3}, 12) が b と一致するかを調べる。
import itertools
from pseudo import Array, report

def count_lines(length, w, a):
    lines, used = 1, 0
    for i in range(1, length.length + 1):
        if used == 0:
            used = length[i]
        elif a(used, length[i], w):
            used = used + 1 + length[i]
        else:
            lines = lines + 1
            used = length[i]
    return lines

def reference(words, w):
    """図の規則：空白1文字とその単語を置いて w を超えるなら改行（ちょうど w は置ける）"""
    rows = [[]]
    for x in words:
        cur = rows[-1]
        if not cur:
            cur.append(x)
        elif sum(cur) + len(cur) - 1 + 1 + x <= w:
            cur.append(x)
        else:
            rows.append([x])
    return len(rows)

OPTIONS = {
    "ア": (lambda u, x, w: u + x <= w, 2),
    "イ": (lambda u, x, w: u + 1 + x <= w, 3),
    "ウ": (lambda u, x, w: u + 1 + x <= w, 4),
    "エ": (lambda u, x, w: u + 1 + x < w, 3),
    "オ": (lambda u, x, w: u + 1 + x < w, 4),
}
CASES = []
for w in (1, 3, 5, 12):
    for n in (1, 2, 3, 4):
        for words in itertools.product(range(1, w + 1), repeat=n):
            if len(CASES) < 3000 or n <= 2:
                CASES.append((list(words), w))
CASES.append(([3, 2, 6, 5, 3, 3], 12))
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    bad = [(ws, w) for ws, w in CASES if count_lines(Array(ws), w, a) != reference(ws, w)]
    got = count_lines(Array([3, 2, 6, 5, 3, 3]), 12, a)
    ok = not bad and got == b
    notes[m] = f"規則と違う入力 {bad[:2]}（{len(bad)}個）, countLines(例)={got}, b={b}"
    if ok:
        correct.append(m)
report(correct, notes)
