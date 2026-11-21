# alg-0253：dst の後ろから大きい方を置いて併合する
from pseudo import Array, report

def merge_into(dst, m, src, n, a, b, snap):
    i, j, k = m, n, m + n
    while i >= 1 and j >= 1:
        if a(dst, src, i, j):
            dst[k] = dst[i]; i -= 1
        else:
            dst[k] = src[j]; j -= 1
        k -= 1
    snap.append(dst.to_list())     # 最初の while を抜けた時点
    guard = 0
    while b(i, j):
        dst[k] = src[j]; j -= 1; k -= 1
        guard += 1
        if guard > 100:
            raise RuntimeError("無限ループ")
    return dst.to_list()

GT = lambda d, s, i, j: d[i] > s[j]
LT = lambda d, s, i, j: d[i] < s[j]
BI = lambda i, j: i >= 1
BJ = lambda i, j: j >= 1
OPTIONS = {
    "ア": (GT, BI, [4, 4, 5, 6, 7, 9]),
    "イ": (GT, BJ, [4, 4, 5, 6, 7, 9]),
    "ウ": (GT, BJ, [1, 4, 5, 6, 7, 9]),
    "エ": (GT, BJ, [1, 1, 1, 1, 0, 0]),
    "オ": (LT, BJ, [4, 6, 9, 1, 5, 7]),
    "カ": (LT, BI, [4, 6, 9, 1, 5, 7]),
}
CASES = [([4, 6, 9], [1, 5, 7]), ([1, 2], [3, 4, 5]), ([5, 6, 7], [1, 2]), ([3], [3]), ([1], [0]), ([2, 2], [1, 2, 3])]

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        snap = []
        merge_into(Array([4, 6, 9, 0, 0, 0]), 3, Array([1, 5, 7]), 3, a, b, snap)
        first = snap[0]
        fails = []
        for d, s in CASES:
            got = merge_into(Array(d + [0] * len(s)), len(d), Array(s), len(s), a, b, [])
            if got != sorted(d + s):
                fails.append((d, s, got))
        ok = not fails and first == c
        notes[mark] = f"最初の while 後 {first}（記述 c={c}）、整列の失敗 {fails[:2]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
