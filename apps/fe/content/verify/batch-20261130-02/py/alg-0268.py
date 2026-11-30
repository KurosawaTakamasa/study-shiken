# alg-0268：0・1・2 の三つに分ける整列（オランダ国旗）
import itertools
from pseudo import Array, report

def sort_three(data, a, b_mid_inc):
    low = 1; mid = 1; high = data.length
    steps = 0
    while a(mid, high):
        steps += 1
        if steps > 1000:
            raise RuntimeError("無限ループ")
        if data[mid] == 0:
            data[low], data[mid] = data[mid], data[low]
            low += 1; mid += 1
        elif data[mid] == 1:
            mid += 1
        else:
            tmp = data[high]; data[high] = data[mid]; data[mid] = tmp
            if b_mid_inc:
                mid += 1
            high -= 1
    return data

OPTIONS = {
    "ア": (lambda m, h: m <= h, False),
    "イ": (lambda m, h: m <= h, True),
    "ウ": (lambda m, h: m < h, False),
    "エ": (lambda m, h: m < h, True),
}
CASES = [list(p) for L in range(1, 7) for p in itertools.product([0, 1, 2], repeat=L)]

correct, notes = [], {}
for mark, (a, inc) in OPTIONS.items():
    bad = []
    for c in CASES:
        try:
            got = sort_three(Array(c), a, inc).to_list()
        except Exception as e:
            got = f"エラー {e}"
        if got != sorted(c):
            bad.append((c, got))
    ok = not bad
    notes[mark] = f"{len(CASES)}通りの入力のうち不一致 {len(bad)}件" + (f"（例 {bad[0][0]} → {bad[0][1]}）" if bad else "")
    if ok:
        correct.append(mark)
report(correct, notes)
