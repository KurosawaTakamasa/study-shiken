# alg-0245：shortest を書き写し，空欄 a・b に各選択肢を入れて実行する。
# 全区間を調べる素朴な計算（brute）と，ランダムな入力で比べる。c は例の呼出しの (戻り値, moves)。
import random
from pseudo import Array, report


def shortest(a, s, cond, width):
    n = a.length
    best = n + 1
    total = 0
    left = 1
    moves = 0
    for right in range(1, n + 1):
        total += a[right]
        while cond(total, s):
            if width(right, left) < best:
                best = width(right, left)
            total -= a[left]
            left += 1
            moves += 1
    return (0 if best == n + 1 else best), moves


def brute(lst, s):
    n = len(lst)
    best = 0
    for i in range(n):
        for j in range(i, n):
            if sum(lst[i:j + 1]) >= s and (best == 0 or j - i + 1 < best):
                best = j - i + 1
    return best


GE = lambda t, s: t >= s
GT = lambda t, s: t > s
W1 = lambda r, l: r - l + 1
W0 = lambda r, l: r - l
OPTIONS = {"ア": (GE, W1, (2, 5)), "イ": (GE, W1, (4, 5)), "ウ": (GE, W1, (2, 6)),
           "エ": (GE, W0, (1, 5)), "オ": (GT, W1, (3, 4))}
random.seed(1)
TESTS = [([3, 1, 2, 6, 1, 1, 4, 2], 8), ([5], 5), ([5], 6), ([1, 1, 1], 3), ([2, 2, 2], 100)]
TESTS += [([random.randint(1, 9) for _ in range(random.randint(1, 10))], random.randint(1, 30)) for _ in range(300)]
correct, notes = [], {}
for mark, (cond, width, c) in OPTIONS.items():
    try:
        bad = [(x, s) for x, s in TESTS if shortest(Array(x), s, cond, width)[0] != brute(x, s)]
        ex = shortest(Array(TESTS[0][0]), 8, cond, width)
        ok = not bad and ex == c
        notes[mark] = f"例の (戻り値, moves)={ex}，c={c}，誤った入力 {len(bad)} 件" + (f"（例 {bad[0]}）" if bad else "")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
