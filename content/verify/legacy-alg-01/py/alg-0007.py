"""
alg-0007：挿入ソート
  while の中で繰返しを終える条件 a と、key を入れる位置 b の組合せを選ぶ問題。
確かめ方：
  6つの選択肢をそれぞれ当てはめた insertionSort を、いろいろな入力
  （ばらばら、整列済み、逆順、同じ値を含む、要素数1・2、負の数）で実行し、
  Python の sorted と同じ昇順になるかを調べる。
"""
from pseudo import Array, report


def insertion_sort(data, a, b):
    """空欄 a（終了条件）・b（格納位置）に選択肢の式を入れた insertionSort"""
    for i in range(2, data.length + 1):      # for (i を 2 から dataの要素数 まで 1 ずつ増やす)
        key = data[i]                        #   key ← data[i]
        j = i - 1                            #   j ← i − 1
        while j >= 1:                        #   while (j ≧ 1)
            if a(data, j, key):              #     if (a)
                break                        #       繰返し処理を終了する
            data[j + 1] = data[j]            #     data[j + 1] ← data[j]
            j = j - 1                        #     j ← j − 1
        data[b(i, j)] = key                  #   data[b] ← key
    return data


LE = lambda d, j, k: d[j] <= k    # data[j] ≦ key
GT = lambda d, j, k: d[j] > k     # data[j] > key
OPTIONS = {
    "ア": (LE, lambda i, j: j),
    "イ": (LE, lambda i, j: j + 1),
    "ウ": (LE, lambda i, j: i),
    "エ": (GT, lambda i, j: j),
    "オ": (GT, lambda i, j: j + 1),
    "カ": (GT, lambda i, j: i),
}
CASES = [
    [5, 2, 4, 6, 1, 3],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [3, 1, 3, 2, 1],
    [7],
    [2, 1],
    [1, 2],
    [0, -3, 8, -3, 2],
    [4, 4, 4],
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = []
    try:
        for x in CASES:
            got.append(insertion_sort(Array(x), a, b).to_list())
        bad = [(x, g) for x, g in zip(CASES, got) if g != sorted(x)]
        ok = not bad
        notes[mark] = "すべての入力で昇順になる" if ok else f"昇順にならない例：{bad[0][0]} → {bad[0][1]}（ほか{len(bad)-1}件）"
    except Exception as e:
        ok = False
        notes[mark] = f"実行時エラー（入力 {CASES[len(got)]}）：{e}"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
