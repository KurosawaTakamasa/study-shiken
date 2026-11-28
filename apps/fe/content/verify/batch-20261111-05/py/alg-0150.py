# alg-0150 右上から始める階段探索：空欄 a・b と c（戻り値）
import random
from pseudo import Array2D, report

T = [[1, 4, 7, 11, 15], [2, 5, 8, 12, 19], [3, 6, 9, 16, 22], [10, 13, 14, 17, 24]]

def stair(t, target, a, b):
    r, c, cnt = 1, t.cols, 0
    while r <= t.rows and c >= 1:
        cnt += 1
        if t[r, c] == target:
            return cnt
        elif t[r, c] > target:
            r, c = a(r, c)
        else:
            r, c = b(r, c)
    return -1

left = lambda r, c: (r, c - 1)
down = lambda r, c: (r + 1, c)
OPTIONS = {"ア": (left, down, 6), "イ": (down, left, 7), "ウ": (down, left, -1),
           "エ": (left, down, 7), "オ": (left, down, 8)}

def rand_table():
    # 行・列とも昇順、値が全て異なる表を作る（ヤング図形の形）
    R, C = random.randint(1, 5), random.randint(1, 5)
    g = [[0] * C for _ in range(R)]
    for i in range(R):
        for j in range(C):
            base = max(g[i - 1][j] if i else 0, g[i][j - 1] if j else 0)
            g[i][j] = base + random.randint(1, 3)
    vals = {v for row in g for v in row}
    if len(vals) != R * C:
        return None
    return g

random.seed(2)
tables = [T] + [x for x in (rand_table() for _ in range(400)) if x]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        bad = None
        for g in tables:
            vals = {v for row in g for v in row}
            for tgt in range(0, max(vals) + 2):
                got = stair(Array2D(g), tgt, a, b)
                if (got != -1) != (tgt in vals):
                    bad = (g, tgt); break
            if bad: break
        v = stair(Array2D(T), 13, a, b)
        ok = bad is None and v == c
        notes[mark] = f"探索の正しさ:{'OK' if bad is None else 'NG ' + str(bad)} stairSearch(t,13)={v}（選択肢のc={c}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
