# alg-0300：挿入ソートでずらした回数。sortCount を書き直して実行する。
from pseudo import Array, report


def sort_count(lst):
    data = Array(lst)
    n = data.length
    count = 0
    for i in range(2, n + 1):
        key = data[i]
        j = i - 1
        while (j >= 1) and (data[j] > key):  # 短絡評価（and の左が偽なら右を見ない）
            data[j + 1] = data[j]
            count += 1
            j -= 1
        data[j + 1] = key
    return count, data.to_list()


def inversions(lst):
    return sum(1 for x in range(len(lst)) for y in range(x + 1, len(lst)) if lst[x] > lst[y])


src = [3, 5, 1, 2, 6, 1, 3]
got, sorted_ = sort_count(src)
assert sorted_ == sorted(src)
assert got == inversions(src)
for t in ([1], [2, 1], [1, 1, 1], [5, 4, 3, 2, 1]):
    assert sort_count(t)[0] == inversions(t)
print("戻り値", got)

OPTIONS = {"ア": 2, "イ": 4, "ウ": 6, "エ": 8, "オ": 10, "カ": 12}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = v == got
    notes[mark] = f"{v}：{'戻り値と一致' if ok else f'戻り値 {got} と違う'}"
    if ok:
        correct.append(mark)
report(correct, notes)
