# alg-0119 間隔を空けた挿入ソート（gapSort）。プログラムに空欄はないので、実行して a・b を求め、各選択肢と比べる。
from pseudo import Array, report

def gapSort(data, h):
    moved = 0
    for i in range(h + 1, data.length + 1):
        key = data[i]
        j = i - h
        while j >= 1:
            if data[j] <= key:
                break
            data[j + h] = data[j]
            moved += 1
            j -= h
        data[j + h] = key
    return moved

d = Array([6, 9, 2, 8, 4, 1, 5, 3])
mv = gapSort(d, 3)
got = (d.to_list(), mv)
print("gapSort(3):", got)

# 境界の確認：h=1 なら普通の挿入ソートで全体が昇順になる／要素数1
d1 = Array([6, 9, 2, 8, 4, 1, 5, 3]); m1 = gapSort(d1, 1); print("h=1:", d1, m1)
assert d1.to_list() == sorted([6, 9, 2, 8, 4, 1, 5, 3])
d2 = Array([7]); print("n=1:", gapSort(d2, 3), d2)
# 各グループが昇順になっているか
for s in range(1, 4):
    g = [d[i] for i in range(s, 9, 3)]
    assert g == sorted(g), g

OPTIONS = {
    "ア": ([2, 6, 9, 1, 4, 8, 3, 5], 6),
    "イ": ([5, 3, 1, 6, 4, 2, 8, 9], 4),
    "ウ": ([5, 3, 1, 6, 4, 2, 8, 9], 6),
    "エ": ([1, 2, 3, 4, 5, 6, 8, 9], 19),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    ok = (a, b) == got
    notes[m] = f"a一致={a == got[0]}, b一致={b == got[1]}（実行結果 data={got[0]}, 戻り値={got[1]}）"
    if ok:
        correct.append(m)
report(correct, notes)
