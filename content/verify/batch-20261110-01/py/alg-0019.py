"""alg-0019：選択ソートのトレース。i が 3 の処理後の data と戻り値を求め、各選択肢と比べる。"""
from pseudo import Array, report

def selection_sort(data, snap_at=None):
    n = data.length
    cnt = 0
    snap = None
    for i in range(1, n - 1 + 1):
        m = i
        for j in range(i + 1, n + 1):
            if data[j] < data[m]:
                m = j
        if i != m:
            cnt += 1
        tmp = data[i]; data[i] = data[m]; data[m] = tmp
        if i == snap_at:
            snap = data.to_list()
    return cnt, snap

cnt, snap = selection_sort(Array([5, 3, 8, 1, 4]), snap_at=3)
print("i=3 直後:", snap, "戻り値:", cnt)
# 境界：要素数1（外側の繰返しは0回）、同じ値の並び、整列済み、逆順
print("要素数1:", selection_sort(Array([7])))
print("同じ値:", selection_sort(Array([2, 2, 2])))
print("整列済み:", selection_sort(Array([1, 2, 3, 4])))
print("逆順:", selection_sort(Array([4, 3, 2, 1])))

OPTIONS = {
    "ア": ([1, 3, 8, 5, 4], 2),
    "イ": ([1, 3, 4, 5, 8], 2),
    "ウ": ([1, 3, 4, 5, 8], 4),
    "エ": ([1, 3, 4, 8, 5], 3),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == snap and b == cnt)
    notes[mark] = f"a {'一致' if a == snap else '不一致'}（実際 {snap}）、b {'一致' if b == cnt else '不一致'}（実際 {cnt}）"
    if ok:
        correct.append(mark)
report(correct, notes)
