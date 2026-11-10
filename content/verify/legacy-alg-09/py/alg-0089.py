"""
alg-0089：疎行列の圧縮 compress（記述中の空欄 a=cols、b=vals）
  行ごと（i）・列ごと（j）の順に走査し、0でない成分の行・列・値を末尾に追加する。
確かめ方：
  問題文の3行4列の行列を Array2D に書き写し、compress を実行して cols と vals を求め、
  各選択肢の組と比べる。
"""
from pseudo import Array, Array2D, report

# 問題文の行列
#   0 5 0 0
#   0 0 0 3
#   7 0 2 0
M = Array2D([[0, 5, 0, 0], [0, 0, 0, 3], [7, 0, 2, 0]])

rows = Array([])   # 大域: 整数型の配列: rows ← {}
cols = Array([])   # 大域: 整数型の配列: cols ← {}
vals = Array([])   # 大域: 整数型の配列: vals ← {}


def compress(m):
    for i in range(1, m.rows + 1):          # for (i を 1 から mの行数 まで 1 ずつ増やす)
        for j in range(1, m.cols + 1):      #   for (j を 1 から mの列数 まで 1 ずつ増やす)
            if m[i, j] != 0:                #     if (m[i, j] が 0 と等しくない)
                rows.append(i)              #       rowsの末尾 に i を追加する
                cols.append(j)              #       colsの末尾 に j を追加する
                vals.append(m[i, j])        #       valsの末尾 に m[i, j] を追加する


compress(M)

OPTIONS = {
    "ア": ([1, 2, 3, 3], [5, 3, 7, 2]),
    "イ": ([1, 2, 3, 4], [7, 5, 2, 3]),
    "ウ": ([2, 4, 1, 3], [5, 3, 7, 2]),
    "エ": ([2, 4, 1, 3], [7, 5, 2, 3]),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_a, ok_b = cols == a, vals == b
    notes[mark] = (f"a={a}（{'一致' if ok_a else '不一致'}）, b={b}（{'一致' if ok_b else '不一致'}）"
                   f"；実行結果 rows={rows} cols={cols} vals={vals}")
    if ok_a and ok_b:
        correct.append(mark)
report(correct, notes)
