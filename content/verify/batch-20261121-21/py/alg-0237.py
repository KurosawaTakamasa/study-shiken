# alg-0237：降順の区間を逆順にしてから連を数える
from pseudo import Array, report

def prepare_runs(a, cond_le, b_next, max_steps=10000):
    n = a.length; i = 1; count = 1; steps = 0
    while i <= n:
        steps += 1
        if steps > max_steps: raise RuntimeError("無限ループ（i が進まない）")
        j = i
        while j < n and ((a[j + 1] <= a[j]) if cond_le else (a[j + 1] < a[j])):  # j<n が偽なら右は評価しない
            j += 1
        lo, hi = i, j
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]; lo += 1; hi -= 1
        i = j + 1 if b_next else j
    for k in range(2, n + 1):
        if a[k - 1] > a[k]: count += 1
    return count, a.to_list()

def stable_ok(cond_le):
    # 等しい値の並び順が入れ替わらないか：(値, 元の位置) の組で確かめる
    vals = [(5, 'a'), (5, 'b'), (3, 'c')]
    class V:
        def __init__(s, v, t): s.v, s.t = v, t
        def __lt__(s, o): return s.v < o.v
        def __le__(s, o): return s.v <= o.v
        def __gt__(s, o): return s.v > o.v
    arr = Array([V(*x) for x in vals])
    prepare_runs(arr, cond_le, True)
    tags = [x.t for x in arr.to_list()]
    return tags.index('a') < tags.index('b')

OPTIONS = {
    "ア": (False, True, 4), "イ": (False, True, 5), "ウ": (True, True, 3),
    "エ": (True, True, 4), "オ": (False, False, 4), "カ": (True, False, 3),
}
correct, notes = [], {}
for mark, (le, nxt, c) in OPTIONS.items():
    try:
        cnt, arr = prepare_runs(Array([6, 4, 4, 2, 8, 9, 7, 3, 5]), le, nxt)
        st = stable_ok(le)
        ok = st and cnt == c
        notes[mark] = f"戻り値 {cnt}，並べ替え後 {arr}，記述c={c}，等しい値の順序が保たれる={st}"
    except Exception as e:
        ok = False; notes[mark] = f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
