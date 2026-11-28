"""
alg-0035：クイックソートの分割処理 partition の実行結果を答える問題
  data = {6, 2, 8, 3, 9, 5} で partition(1, 6) を呼んだ後の data（空欄a）と戻り値（空欄b）を選ぶ。
確かめ方：
  擬似言語を Array（要素番号1から）で忠実に書き直して実行し、各選択肢（ア〜オ）の
  (a, b) の組と実行結果が一致するかを比べる。
  あわせて、partition が仕様（基準値以下が前、基準値より大きいものが後ろ）を満たすかを
  境界の入力（要素数1、全部同じ値、昇順・降順）でも確かめる。
"""
from pseudo import Array, report

data = None   # 大域: 整数型の配列: data


def partition(lo, hi):
    global data
    pivot = data[hi]                            # 整数型: pivot ← data[hi]
    i = lo - 1                                  # 整数型: i ← lo − 1
    for j in range(lo, hi - 1 + 1):             # for (j を lo から hi − 1 まで 1 ずつ増やす)
        if data[j] <= pivot:                    #   if (data[j] ≦ pivot)
            i = i + 1                           #     i ← i + 1
            tmp = data[i]                       #     tmp ← data[i]
            data[i] = data[j]                   #     data[i] ← data[j]
            data[j] = tmp                       #     data[j] ← tmp
    tmp = data[i + 1]                           # tmp ← data[i + 1]
    data[i + 1] = data[hi]                      # data[i + 1] ← data[hi]
    data[hi] = tmp                              # data[hi] ← tmp
    return i + 1                                # return i + 1


# 問題文の例
data = Array([6, 2, 8, 3, 9, 5])
ret = partition(1, 6)
result = data.to_list()
print("例の結果 data =", data, "戻り値 =", ret)

# 境界の入力で、分割の性質を確かめる（問題文の説明とプログラムが食い違っていないか）
for arr in ([7], [4, 4, 4], [1, 2, 3, 4], [4, 3, 2, 1], [6, 2, 8, 3, 9, 5]):
    data = Array(arr)
    p = partition(1, len(arr))
    lst = data.to_list()
    pv = lst[p - 1]
    okp = all(x <= pv for x in lst[:p - 1]) and all(x > pv for x in lst[p:])
    print("境界", arr, "→", lst, "戻り値", p, "性質OK" if okp else "性質NG")

OPTIONS = {
    "ア": ([2, 3, 5, 6, 8, 9], 3),
    "イ": ([2, 3, 5, 6, 9, 8], 2),
    "ウ": ([2, 3, 5, 6, 9, 8], 3),
    "エ": ([2, 3, 5, 8, 9, 6], 3),
    "オ": ([5, 2, 3, 6, 8, 9], 1),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_a, ok_b = a == result, b == ret
    notes[mark] = f"a={a}（{'一致' if ok_a else '実行結果 ' + str(result) + ' と違う'}）, b={b}（{'一致' if ok_b else '実行結果 ' + str(ret) + ' と違う'}）"
    if ok_a and ok_b:
        correct.append(mark)
report(correct, notes)
