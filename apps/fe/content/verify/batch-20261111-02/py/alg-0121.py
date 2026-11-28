# alg-0121 奇偶転置ソート。実行して k=2 の直後の data と、初めて昇順になる k を求める。
from pseudo import Array, mod, report

def oddEvenSort(data, snapshots):
    n = data.length
    for k in range(1, n + 1):
        start = 1 if mod(k, 2) == 1 else 2
        for j in range(start, n - 1 + 1, 2):
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
        snapshots.append((k, data.to_list()))

snaps = []
d = Array([6, 2, 5, 1, 4, 3])
oddEvenSort(d, snaps)
for s in snaps: print(s)
a_got = dict(snaps)[2]
b_got = next(k for k, v in snaps if v == sorted(v))
print("a =", a_got, "b =", b_got)
assert d.to_list() == [1, 2, 3, 4, 5, 6]
# 境界：要素数1、2、逆順
for x in ([5], [2, 1], [6, 5, 4, 3, 2, 1], [3, 3, 1]):
    e = Array(x); oddEvenSort(e, []); assert e.to_list() == sorted(x), (x, e)

OPTIONS = {
    "ア": ([2, 6, 1, 5, 3, 4], 5),
    "イ": ([2, 1, 6, 3, 5, 4], 5),
    "ウ": ([2, 1, 6, 3, 5, 4], 6),
    "エ": ([2, 1, 4, 3, 5, 6], 4),
    "オ": ([2, 1, 6, 3, 5, 4], 4),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == a_got}, b一致={b == b_got}（実行：k=2後 {a_got}, 初めて昇順 k={b_got}）"
    if a == a_got and b == b_got:
        correct.append(m)
report(correct, notes)
