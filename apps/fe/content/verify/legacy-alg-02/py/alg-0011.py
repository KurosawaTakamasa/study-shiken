"""
alg-0011：バブルソートの交換回数
  関数 bubbleSort を bubbleSort({4, 1, 3, 5, 2}) として呼び出したとき、
    a：外側の繰返しの1回目（i が 5 のとき）が終わった直後の data
    b：戻り値（要素を交換した回数）
  の組合せを選ぶ問題。

確かめ方：
  擬似言語のプログラムを1行ずつ Python に書き直し（配列は pseudo.Array で要素番号1から）、
  外側の for の1回目が終わった時点の data を記録しながら実行する。
  得られた (a, b) と、解答群ア〜オの組を1つずつ比べる。
  あわせて、境界の入力（要素数1、同じ値の並び、整列済み、逆順）でも、
  交換回数が「転倒数（前にあるほうが大きい組の数）」と一致し、昇順に並ぶことを確かめる。
"""
from pseudo import Array, report


def bubble_sort(data, snapshots):
    """
    擬似言語の bubbleSort をそのまま書き直したもの。
    snapshots には、外側の繰返しが1回終わるごとの data の様子（list）を入れていく。
    戻り値は cnt（交換した回数）。
    """
    cnt = 0                                          # 整数型: cnt ← 0
    for i in range(data.length, 2 - 1, -1):          # for (i を dataの要素数 から 2 まで 1 ずつ減らす)
        for j in range(1, (i - 1) + 1):              #   for (j を 1 から i − 1 まで 1 ずつ増やす)
            if data[j] > data[j + 1]:                #     if (data[j] > data[j + 1])
                tmp = data[j]                        #       tmp ← data[j]
                data[j] = data[j + 1]                #       data[j] ← data[j + 1]
                data[j + 1] = tmp                    #       data[j + 1] ← tmp
                cnt = cnt + 1                        #       cnt ← cnt + 1
        snapshots.append((i, data.to_list()))        # （外側の1回分が終わった直後の様子を記録）
    return cnt                                       # return cnt


def inversions(xs):
    """転倒数（i < j かつ xs[i] > xs[j] となる組の数）。バブルソートの交換回数と一致するはず"""
    return sum(1 for p in range(len(xs)) for q in range(p + 1, len(xs)) if xs[p] > xs[q])


# --- 問題文の例を実行 ---
data = Array([4, 1, 3, 5, 2])
snaps = []
ret = bubble_sort(data, snaps)
first_i, first_data = snaps[0]
print(f"外側1回目（i = {first_i}）の直後の data = {first_data}")
print(f"全体の様子 = {snaps}")
print(f"戻り値 = {ret}、最後の data = {data}")
assert first_i == 5
assert data.to_list() == [1, 2, 3, 4, 5]

# --- 境界の入力で、プログラムの書き直しが正しいかを確かめる ---
for xs in ([7], [2, 2, 2], [1, 2, 3, 4], [4, 3, 2, 1], [3, 1, 2, 1], [5, 4, 3, 2, 1, 0]):
    d = Array(xs)
    c = bubble_sort(d, [])
    print(f"入力 {xs} → {d.to_list()}、交換 {c} 回（転倒数 {inversions(xs)}）")
    assert d.to_list() == sorted(xs) and c == inversions(xs)

# --- 解答群と比べる ---
OPTIONS = {
    "ア": ([1, 3, 4, 2, 5], 4),
    "イ": ([1, 3, 4, 2, 5], 5),
    "ウ": ([1, 2, 3, 4, 5], 5),
    "エ": ([1, 3, 2, 4, 5], 5),
    "オ": ([1, 3, 4, 2, 5], 6),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_a = a == first_data
    ok_b = b == ret
    if ok_a and ok_b:
        correct.append(mark)
    notes[mark] = (f"a={a}（実行結果 {first_data}：{'一致' if ok_a else '不一致'}）、"
                   f"b={b}（実行結果 {ret}：{'一致' if ok_b else '不一致'}）")
report(correct, notes)
