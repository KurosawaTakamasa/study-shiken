# alg-0191：n クイーン（n=4）。空欄 a・b を当てはめて置き方を数え、総当たりの正しい数と比べる。
from itertools import permutations
from pseudo import Array, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
A = {"noabs": lambda row, r, c, p: (row - r) == (c - p), "abs": lambda row, r, c, p: (row - r) == abs(c - p)}
ROWS = [("noabs", "used", 2), ("noabs", "pos", 7), ("abs", "pos", 2),
        ("abs", "pos", 7), ("abs", "used", 2), ("abs", "used", 7)]

def solve(n, a, b):
    pos = Array([0] * n)
    used = Array([False] * n)
    st = {"cnt": 0}
    def safe(row, c):
        if used[c]:
            return False
        for r in range(1, row - 1 + 1):
            if a(row, r, c, pos[r]):
                return False
        return True
    def place(row):
        if row > n:
            st["cnt"] += 1
            return
        for c in range(1, n + 1):
            if safe(row, c):
                pos[row] = c
                used[c] = True
                place(row + 1)
                if b == "used":
                    used[c] = False
                else:
                    pos[row] = 0
    place(1)
    return st["cnt"]

def truth(n):   # 総当たり：列の並べ方のうち、斜めに並ぶ組がないもの
    return sum(1 for p in permutations(range(n))
               if all(abs(p[i] - p[j]) != j - i for i in range(n) for j in range(i + 1, n)))

correct, notes = [], {}
for mark, (a, b, c) in zip(MARKS, ROWS):
    try:
        got = {n: solve(n, A[a], b) for n in (1, 4, 5, 6)}
        exp = {n: truth(n) for n in (1, 4, 5, 6)}
        ok = got == exp and got[4] == c
        notes[mark] = f"a={a}, b={b}：n=4 で cnt={got[4]}（解答群 {c}）、n=1,4,5,6 の結果 {got}、正しい数 {exp}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
