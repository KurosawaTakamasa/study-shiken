"""
alg-0189（最後に交換した位置まで調べる範囲を縮めるバブルソート）のトレース表を作るプログラム。
関数 bubbleSort を bubbleSort({3, 5, 2, 1, 4, 7, 6, 8}) として動かし，while の繰返し（1回の走査）ごとに，
走査の番号・走査を始めるときの last・その走査で比べた回数・走査の後の pos・走査の後の data・cnt を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが「昇順に整列でき，戻り値も合う」ことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def bubble_sort(values, update="pos", trace=False):
    """
    擬似言語の bubbleSort を，そのまま書き直したもの。
    update は空欄 a に入れる式（"pos"，"pos + 1"，"pos − 1"，"last − 1"）。
    戻り値は（比べた回数 cnt，整列後の並び）。繰返しが終わらないときは cnt を None にする。
    """
    data = Array(values)
    last = data.length
    cnt = 0
    scan = 0
    while last > 1:
        scan += 1
        start_last = last
        before = cnt
        pos = 0
        for j in range(1, last):
            cnt += 1
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                pos = j
        if update == "pos":
            last = pos
        elif update == "pos + 1":
            last = pos + 1
        elif update == "pos − 1":
            last = pos - 1
        elif update == "last − 1":
            last = last - 1
        else:
            raise ValueError(update)
        if trace:
            emit([scan, start_last, cnt - before, pos, repr(data), cnt])
        if scan > 1000:
            return None, data.to_list()
    return cnt, data.to_list()


def count_no_shrink(values):
    """調べる範囲を全く縮めず，交換が起きなかった走査で終わるとした場合の比べた回数（読み違えの例）"""
    data = list(values)
    cnt = 0
    while True:
        swapped = False
        for j in range(len(data) - 1):
            cnt += 1
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                swapped = True
        if not swapped:
            return cnt


VALUES = [3, 5, 2, 1, 4, 7, 6, 8]
SORTED = sorted(VALUES)

cnt, result = bubble_sort(VALUES, "pos", trace=True)
assert result == SORTED and cnt == 13

# 読み違えたときの値（誤りの選択肢の元）
cnt_plus, result_plus = bubble_sort(VALUES, "pos + 1")
assert result_plus == SORTED and cnt_plus == 16  # 整列はできるが，比べなくてよい要素まで比べる
cnt_minus, result_minus = bubble_sort(VALUES, "pos − 1")
assert result_minus != SORTED  # 整列できない
cnt_dec, result_dec = bubble_sort(VALUES, "last − 1")
assert result_dec == SORTED and cnt_dec == 28  # 範囲を毎回1ずつ縮めるだけ
assert count_no_shrink(VALUES) == 28  # 範囲を全く縮めない

# 解答群（a に入れる式，b の値）。正解の組合せだけが「整列でき，戻り値が b と等しい」
CHOICES = {
    "ア": ("pos", 13),
    "イ": ("pos", 16),
    "ウ": ("pos", 28),
    "エ": ("pos + 1", 13),
    "オ": ("pos − 1", 13),
    "カ": ("last − 1", 13),
}
ok = []
for label, (update, b) in CHOICES.items():
    c, r = bubble_sort(VALUES, update)
    if r == SORTED and c == b:
        ok.append(label)
assert ok == ["ア"], ok
