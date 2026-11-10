# alg-0089：疎行列の圧縮。compress を実行し，cols・vals を各選択肢と比べる。
from pseudo import Array, Array2D, report

def compress(m):
    rows, cols, vals = Array([]), Array([]), Array([])
    for i in range(1, m.rows + 1):
        for j in range(1, m.cols + 1):
            if m[i, j] != 0:
                rows.append(i); cols.append(j); vals.append(m[i, j])
    return rows.to_list(), cols.to_list(), vals.to_list()

M = Array2D([[0, 5, 0, 0], [0, 0, 0, 3], [7, 0, 2, 0]])
r, c, v = compress(M)
# 境界：全部0の行列，1×1
assert compress(Array2D([[0, 0], [0, 0]])) == ([], [], [])
assert compress(Array2D([[9]])) == ([1], [1], [9])
OPTIONS = {"ア": ([1, 2, 3, 3], [5, 3, 7, 2]), "イ": ([1, 2, 3, 4], [7, 5, 2, 3]),
           "ウ": ([2, 4, 1, 3], [5, 3, 7, 2]), "エ": ([2, 4, 1, 3], [7, 5, 2, 3])}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    ok = (a == c and b == v)
    notes[m] = f"実行結果 cols={c}, vals={v}（rows={r}）。a {'一致' if a == c else '不一致'}，b {'一致' if b == v else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
