# alg-0288：2分探索木に挿入し，height と葉の数を求める。空欄 a の2通りで実行する。
from pseudo import Array, report

def build(xs):
    val, left, right = Array([]), Array([]), Array([])
    for x in xs:
        val.append(x); left.append(0); right.append(0)
        k = val.length
        if k > 1:
            p = 1
            while p != 0:
                q = p
                p = left[p] if x < val[p] else right[p]
            if x < val[q]: left[q] = k
            else: right[q] = k
    return val, left, right

def height_fn(left, right, base):
    def height(p):
        if p == 0: return base
        hl, hr = height(left[p]), height(right[p])
        return hl + 1 if hl > hr else hr + 1
    return height

XS = [40, 20, 60, 10, 30, 50, 30, 35, 70, 37]
val, left, right = build(XS)
leaves = sum(1 for k in range(1, val.length + 1) if left[k] == 0 and right[k] == 0)
OPTIONS = {"ア": (-1, 5, 4), "イ": (-1, 6, 4), "ウ": (0, 5, 5), "エ": (0, 6, 3), "オ": (0, 6, 4)}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    h = height_fn(left, right, a)
    v, l1, r1 = build([7])
    single = height_fn(l1, r1, a)(1)   # 根だけの木の高さは 1 のはず
    ok = single == 1 and h(1) == b and leaves == c
    notes[m] = f"a={a}：height(1)={h(1)} 根だけの木={single} 葉={leaves}（記載 b={b}, c={c}）"
    if ok: correct.append(m)
report(correct, notes)
