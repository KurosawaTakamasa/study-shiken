"""
alg-0052：ヒープへの要素の追加（最小ヒープの insert）

問題の要約：
  heap = {2, 5, 3, 8, 6, 4} に insert(1)、insert(7) の順で追加したあとの heap を選ぶ。
  insert は末尾に x を追加し、親（要素番号 i ÷ 2 の商）のほうが大きい間、親と入れ替える。

確かめ方：
  擬似言語の insert を Array（要素番号1から）で一行ずつ書き直して実行し、
  結果と一致する選択肢を探す。境界の入力（空のヒープ、要素1つ、同じ値の並び）でも
  ヒープの性質（親 ≦ 子）が保たれることを確かめる。
"""
from pseudo import Array, div, report

heap = Array()   # 大域: 整数型の配列: heap


def insert(x):
    # ○insert(整数型: x)
    heap.append(x)                       # heapの末尾 に x を追加する
    i = heap.length                      # i ← heapの要素数
    # while ((i > 1) and (heap[i ÷ 2 の商] > heap[i]))
    # Python の and は短絡評価なので、i が 1 のとき heap[0] は評価されない（注記のとおり）
    while i > 1 and heap[div(i, 2)] > heap[i]:
        tmp = heap[div(i, 2)]            # tmp ← heap[i ÷ 2 の商]
        heap[div(i, 2)] = heap[i]        # heap[i ÷ 2 の商] ← heap[i]
        heap[i] = tmp                    # heap[i] ← tmp
        i = div(i, 2)                    # i ← i ÷ 2 の商
    # endwhile


def is_min_heap(h):
    """親 ≦ 子 がすべての要素で成り立つか"""
    return all(h[div(k, 2)] <= h[k] for k in range(2, h.length + 1))


# 問題文の例
heap = Array([2, 5, 3, 8, 6, 4])
insert(1)
after1 = heap.to_list()
insert(7)
result = heap.to_list()
print("insert(1) のあと:", after1)
print("insert(7) のあと:", result)

# 境界の入力：空のヒープから入れる・同じ値・逆順
for seq in ([], [5], [3, 3, 3, 3], [9, 8, 7, 6, 5, 4, 3, 2, 1]):
    heap = Array()
    for v in seq:
        insert(v)
    print("境界", seq, "→", heap.to_list(), "ヒープの性質:", is_min_heap(heap))
    assert is_min_heap(heap)

OPTIONS = {
    "ア": [1, 2, 3, 4, 5, 6, 7, 8],
    "イ": [1, 5, 2, 8, 6, 4, 3, 7],
    "ウ": [1, 2, 3, 5, 6, 4, 7, 8],
    "エ": [2, 5, 3, 8, 6, 4, 1, 7],
    "オ": [1, 5, 2, 7, 6, 4, 3, 8],
}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = opt == result
    h = Array(opt)
    notes[mark] = (f"{'一致' if ok else '不一致'}（実行結果 {result}）。"
                   f"この並びのヒープの性質：{is_min_heap(h)}")
    if ok:
        correct.append(mark)
notes["補足"] = ("insert(1)：1 は要素番号7、親3番目の3と入れ替え→親1番目の2と入れ替えて根へ。"
               "insert(7)：7 は要素番号8、親4番目の8より小さいので入れ替え→親2番目の5は7以下なので止まる。"
               "イは insert(7) で入れ替えをしなかった並び、エは入れ替えを一度もしなかった並び、"
               "ア・ウはヒープの性質は満たすが insert の手順の結果ではない")
report(correct, notes)
