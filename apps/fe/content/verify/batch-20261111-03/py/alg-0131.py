# alg-0131：2分探索木で範囲内の値を数える countRange と呼出し回数 cnt
from pseudo import Array, report

val = Array([40, 20, 60, 10, 30, 50, 70, 25, 35, 45, 65, 5])
left = Array([2, 4, 6, 12, 8, 10, 11, 0, 0, 0, 0, 0])
right = Array([3, 5, 7, 0, 9, 0, 0, 0, 0, 0, 0, 0])

def make(a_expr):
    st = {"cnt": 0}
    def cr(p, lo, hi):
        st["cnt"] += 1
        if p == 0:
            return 0
        if val[p] < lo:
            return cr(a_expr(p), lo, hi)
        elif val[p] > hi:
            return cr(left[p], lo, hi)
        else:
            return 1 + cr(left[p], lo, hi) + cr(right[p], lo, hi)
    return cr, st

A = {"right": lambda p: right[p], "left": lambda p: left[p]}
OPTIONS = {"ア": ("right", 10), "イ": ("right", 17), "ウ": ("right", 25), "エ": ("left", 14), "オ": ("left", 17)}

vals = val.to_list()
def brute(lo, hi): return sum(1 for v in vals if lo <= v <= hi)

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        cr, st = make(A[a])
        r = cr(1, 28, 62); c = st["cnt"]
        # 境界・他の範囲でも個数が正しいか
        ranges = [(lo, hi) for lo in range(0, 80, 3) for hi in range(lo, 80, 4)]
        allok = all(make(A[a])[0](1, lo, hi) == brute(lo, hi) for lo, hi in ranges)
        ok = allok and r == brute(28, 62) and c == b
        notes[mark] = f"a={a}[p]: countRange(1,28,62)={r}(正しい個数 {brute(28,62)}), cnt={c}, 多数の範囲で正しい={allok}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
