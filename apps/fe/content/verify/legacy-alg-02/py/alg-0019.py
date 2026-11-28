"""
alg-0019：選択ソートのトレース
----------------------------------------------------------------
問題の要約：
  selectionSort({5, 3, 8, 1, 4}) を実行したとき，
  a：外側の for で i が 3 のときの処理が終わった直後の data
  b：戻り値（i と m が異なる状態で入替えをした回数 cnt）
  の組合せを選ぶ。
確かめ方：
  擬似言語どおりに Python へ書き直し（配列は pseudo.Array で1から数える），
  i = 3 の繰返しの最後で data を写し取り，戻り値とともに各選択肢と比べる。
  境界として要素数1・整列済み・同じ値の並びでも動かして，プログラム自体の動きを確かめる。
"""
from pseudo import Array, report


def selection_sort(data, snap_at=None):
    snap = None
    n = data.length                    # 整数型: n ← dataの要素数
    cnt = 0                            # 整数型: cnt ← 0
    for i in range(1, n - 1 + 1):      # for (i を 1 から n − 1 まで 1 ずつ増やす)
        m = i                          #   m ← i
        for j in range(i + 1, n + 1):  #   for (j を i + 1 から n まで 1 ずつ増やす)
            if data[j] < data[m]:      #     if (data[j] < data[m])
                m = j                  #       m ← j
        if i != m:                     #   if (i が m と等しくない)
            cnt = cnt + 1              #     cnt ← cnt + 1
        tmp = data[i]                  #   tmp ← data[i]
        data[i] = data[m]              #   data[i] ← data[m]
        data[m] = tmp                  #   data[m] ← tmp
        if i == snap_at:               # i が 3 の処理が終わった直後の data を写し取る
            snap = data.to_list()
    return cnt, snap                   # return cnt


cnt, snap = selection_sort(Array([5, 3, 8, 1, 4]), snap_at=3)
print("i=3 の直後の data:", snap, " 戻り値:", cnt)

# 境界の入力（プログラムの動きの確認）
for v in ([7], [1, 2, 3], [2, 2, 2], [3, 2, 1], [2, 1]):
    d = Array(v)
    c, _ = selection_sort(d)
    print(f"入力 {v} → 整列後 {d.to_list()}，戻り値 {c}")

OPTIONS = {
    "ア": ([1, 3, 8, 5, 4], 2),
    "イ": ([1, 3, 4, 5, 8], 2),
    "ウ": ([1, 3, 4, 5, 8], 4),
    "エ": ([1, 3, 4, 8, 5], 3),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_a, ok_b = (a == snap), (b == cnt)
    notes[mark] = (f"a={a}（実行結果 {snap}：{'一致' if ok_a else '不一致'}），"
                   f"b={b}（実行結果 {cnt}：{'一致' if ok_b else '不一致'}）")
    if ok_a and ok_b:
        correct.append(mark)
report(correct, notes)
