# alg-0123 再帰なしのマージソート。実行して w=2 の回の直後の data と merge の呼出し回数を求める。
from pseudo import Array, report

def mergeSort(vals, snaps):
    data = Array(vals)
    work = Array.of_length(data.length, 0)
    cnt = [0]
    def merge(lo, mid, hi):
        cnt[0] += 1
        i, j, k = lo, mid + 1, lo
        while i <= mid and j <= hi:
            if data[i] <= data[j]:
                work[k] = data[i]; i += 1
            else:
                work[k] = data[j]; j += 1
            k += 1
        while i <= mid:
            work[k] = data[i]; i += 1; k += 1
        while j <= hi:
            work[k] = data[j]; j += 1; k += 1
        for k in range(lo, hi + 1):
            data[k] = work[k]
    n = data.length
    w = 1
    while w < n:
        lo = 1
        while lo + w <= n:
            mid = lo + w - 1
            hi = lo + 2 * w - 1
            if hi > n: hi = n
            merge(lo, mid, hi)
            lo = lo + 2 * w
        snaps[w] = data.to_list()
        w *= 2
    return data.to_list(), cnt[0]

snaps = {}
final, calls = mergeSort([6, 2, 7, 3, 9, 5, 1, 8, 4], snaps)
print(snaps, final, calls)
a_got = snaps[2]
assert final == sorted(final)
# 境界：要素数1、2、5、同じ値
for x in ([1], [2, 1], [5, 4, 3, 2, 1], [3, 3, 3]):
    s = {}; f, c = mergeSort(x, s); assert f == sorted(x); print(x, "merge回数", c)

OPTIONS = {
    "ア": ([2, 6, 3, 7, 5, 9, 1, 8, 4], 8),
    "イ": ([2, 3, 6, 7, 1, 5, 8, 9, 4], 9),
    "ウ": ([2, 3, 6, 7, 1, 4, 5, 8, 9], 8),
    "エ": ([2, 3, 6, 7, 1, 5, 8, 9, 4], 8),
    "オ": ([2, 3, 6, 7, 1, 4, 5, 8, 9], 7),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == a_got}, b一致={b == calls}（実行：w=2後 {a_got}, merge {calls} 回）"
    if a == a_got and b == calls:
        correct.append(m)
report(correct, notes)
