# alg-0237：降順の区間を逆順にしてから連を数える
from pseudo import Array, report

def prepare(a, cond, nxt, limit=1000):
    n = a.length; i = 1; count = 1; steps = 0
    while i <= n:
        steps += 1
        if steps > limit:
            raise RuntimeError("無限ループ（i が進まない）")
        j = i
        while j < n and cond(a[j + 1], a[j]):   # and の右は j < n のときだけ評価
            j += 1
        lo, hi = i, j
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]; lo += 1; hi -= 1
        i = nxt(j)
    for k in range(2, n + 1):
        if a[k - 1] > a[k]:
            count += 1
    return count, a.to_list()

DATA = [6, 4, 4, 2, 8, 9, 7, 3, 5]
LT = lambda x, y: x < y
LE = lambda x, y: x <= y
OPTIONS = {
    "ア": (LT, lambda j: j + 1, 4),
    "イ": (LT, lambda j: j + 1, 5),
    "ウ": (LE, lambda j: j + 1, 3),
    "エ": (LE, lambda j: j + 1, 4),
    "オ": (LT, lambda j: j, 4),
    "カ": (LE, lambda j: j, 3),
}
# 等しい値を含めないこと（安定性）を確かめる例：(値, 印) で比べる
class V:
    def __init__(s, v, t): s.v, s.t = v, t
    def __lt__(s, o): return s.v < o.v
    def __le__(s, o): return s.v <= o.v
    def __gt__(s, o): return s.v > o.v
    def __repr__(s): return f"{s.v}{s.t}"

correct, notes = [], {}
for mark, (cond, nxt, c) in OPTIONS.items():
    try:
        got, arr = prepare(Array(DATA), cond, nxt)
        _, st = prepare(Array([V(3, "a"), V(3, "b"), V(1, "c")]), cond, nxt)
        stable = [x.t for x in st if x.v == 3] == ["a", "b"]
        e1 = prepare(Array([7]), cond, nxt)
        ok = got == c and stable
        notes[mark] = f"戻り値 {got}（c は {c}）、並べ替え後 {arr}、等しい値の順序を保つ {stable}、要素1個 {e1}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
