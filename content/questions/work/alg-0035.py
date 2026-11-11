"""
alg-0035 のトレース表を作るプログラム（作成役の確かめ用）。
data ＝ {6, 2, 8, 3, 9, 5} で partition(1, 6) を動かし，for の1回ごとの j・data[j]・比較の結果・i・処理後の data と，
最後の入替えのあとの data と戻り値を，1行の JSON の配列で出力する。
"""
import json
from pseudo import Array

data = Array([6, 2, 8, 3, 9, 5])
fmt = lambda a: "{" + ", ".join(str(v) for v in a) + "}"


def partition(lo, hi):
    pivot = data[hi]
    i = lo - 1
    for j in range(lo, hi):
        dj = data[j]
        if data[j] <= pivot:
            i = i + 1
            tmp = data[i]; data[i] = data[j]; data[j] = tmp
            after = fmt(data) + (f"（{i}と{j}を交換）" if i != j else "")
            print(json.dumps([str(j), str(dj), "はい", str(i), after], ensure_ascii=False))
        else:
            print(json.dumps([str(j), str(dj), "いいえ", str(i), fmt(data)], ensure_ascii=False))
    tmp = data[i + 1]; data[i + 1] = data[hi]; data[hi] = tmp
    print(json.dumps(["繰返しの後", "－", "－", str(i), fmt(data) + f"（{i + 1}と{hi}を交換），戻り値 {i + 1}"], ensure_ascii=False))
    return i + 1


v = partition(1, 6)
assert data.to_list() == [2, 3, 5, 6, 9, 8] and v == 3
