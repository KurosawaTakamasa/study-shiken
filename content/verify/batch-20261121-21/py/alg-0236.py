# alg-0236：満点の回に続く2回分を加える合計
from pseudo import Array, report

def score(s, cond):
    n = s.length; total = 0
    for i in range(1, n + 1):
        total += s[i]
        if s[i] == 10:
            for j in range(i + 1, i + 3):
                if cond(j, i, n):
                    total += s[j]
    return total

def ref(s):
    t = 0
    for i, v in enumerate(s):
        t += v
        if v == 10: t += sum(s[i + 1:i + 3])
    return t

OPTIONS = {
    "ア": (lambda j, i, n: j < n, 77, 48),
    "イ": (lambda j, i, n: j <= i + 2, 79, 58),
    "ウ": (lambda j, i, n: j <= n, 37, 40),
    "エ": (lambda j, i, n: j <= n, 62, 55),
    "オ": (lambda j, i, n: j <= n, 79, 58),
}
C1, C2 = [10, 10, 10, 5, 2], [2, 10, 5, 3, 10, 10]
EXTRA = [[10], [3], [5, 10, 4], [10, 10]]
correct, notes = [], {}
for mark, (cond, b, c) in OPTIONS.items():
    try:
        r1, r2 = score(Array(C1), cond), score(Array(C2), cond)
        extra = [score(Array(e), cond) for e in EXTRA]
        ok = (r1, r2) == (ref(C1), ref(C2)) == (b, c) and extra == [ref(e) for e in EXTRA]
        notes[mark] = f"戻り値 {r1}，{r2}（正しくは {ref(C1)}，{ref(C2)}），記述 b={b}, c={c}，追加の例 {extra}"
    except Exception as e:
        ok = False; notes[mark] = f"実行時エラー：{e}（記述 b={b}, c={c}）"
    if ok: correct.append(mark)
report(correct, notes)
