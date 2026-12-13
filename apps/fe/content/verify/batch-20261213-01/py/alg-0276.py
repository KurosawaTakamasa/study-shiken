# alg-0276 k 個の数字を取り除いて最小の数を作る（スタック）。a の各候補で実行し、全探索の正解と比べる
from itertools import combinations
from pseudo import Array, report

def removeDigits(d, k, cond):
    st = Array([])
    rest = k
    for i in range(1, d.length + 1):
        while st.length > 0 and rest > 0 and cond(st[st.length], d[i]):
            st.remove_last(); rest -= 1
        st.append(d[i])
    while rest > 0:
        st.remove_last(); rest -= 1
    return st.to_list()

def brute(d, k):
    n = len(d)
    best = None
    for keep in combinations(range(n), n - k):
        v = [d[j] for j in keep]
        if best is None or int("".join(map(str, v))) < int("".join(map(str, best))):
            best = v
    return best

CASES = [([5, 2, 9, 1], 2), ([1, 2, 3, 4], 2), ([4, 2, 2, 7, 3, 5, 3, 6], 3),
         ([2, 2, 3], 1), ([7], 0), ([3, 3, 3, 3], 2), ([9, 8, 7, 6], 3), ([1, 9, 1, 9, 1], 2)]
LT = lambda top, x: top < x
GE = lambda top, x: top >= x
GT = lambda top, x: top > x
B1 = [2, 2, 3, 3, 6]; B2 = [2, 3, 5, 3, 6]
OPTIONS = {"ア": (LT, B1), "イ": (LT, B2), "ウ": (GE, B1), "エ": (GE, B2), "オ": (GT, B1), "カ": (GT, B2)}
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        bad = [(d, k, removeDigits(Array(d), k, cond), brute(d, k)) for d, k in CASES
               if removeDigits(Array(d), k, cond) != brute(d, k)]
        target = removeDigits(Array([4, 2, 2, 7, 3, 5, 3, 6]), 3, cond)
        ok = not bad and target == b
        notes[mark] = f"最小にならない例 {bad[:2]}、b の入力での結果 {target}、b の候補 {b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
