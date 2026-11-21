# alg-0245：shortest の空欄 a・b に各選択肢を入れ、例と総当たりで比べる。moves も求める
import itertools, random
from pseudo import Array, report

def shortest(a_arr, s, cond, length):
    n = a_arr.length
    best = n + 1; total = 0; left = 1; moves = 0
    for right in range(1, n + 1):
        total += a_arr[right]
        while cond(total, s):
            L = length(left, right)
            if L < best:
                best = L
            total -= a_arr[left]
            left += 1; moves += 1
    return (0 if best == n + 1 else best), moves

def brute(xs, s):
    n = len(xs); best = 0
    for i in range(n):
        for j in range(i, n):
            if sum(xs[i:j + 1]) >= s and (best == 0 or j - i + 1 < best):
                best = j - i + 1
    return best

GE = lambda t, s: t >= s
GT = lambda t, s: t > s
LEN1 = lambda l, r: r - l + 1
LEN0 = lambda l, r: r - l
OPTIONS = {"ア": (GE, LEN1, (2, 5)), "イ": (GE, LEN1, (4, 5)), "ウ": (GE, LEN1, (2, 6)),
           "エ": (GE, LEN0, (1, 5)), "オ": (GT, LEN1, (3, 4))}
random.seed(1)
TESTS = [([3, 1, 2, 6, 1, 1, 4, 2], 8), ([5], 5), ([5], 6), ([1, 1, 1], 3), ([2, 2], 4), ([10, 1], 3)]
TESTS += [([random.randint(1, 6) for _ in range(random.randint(1, 8))], random.randint(1, 20)) for _ in range(300)]
correct, notes = [], {}
for mark, (cond, length, c) in OPTIONS.items():
    try:
        ex = shortest(Array([3, 1, 2, 6, 1, 1, 4, 2]), 8, cond, length)
        bad = [(xs, s) for xs, s in TESTS if shortest(Array(xs), s, cond, length)[0] != brute(xs, s)]
        ok = not bad and ex == c
        notes[mark] = f"例の (戻り値, moves)={ex}、c={c}、総当たりと不一致 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
