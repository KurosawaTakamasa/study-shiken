"""
alg-0300（挿入ソートで要素を後ろへずらした回数）のトレース表を作るプログラム。
sortCount({3, 5, 1, 2, 6, 1, 3}) を動かし，i の繰返し1回ごとの値をトレース表の1行として出力します。
ずらした回数は「前にある要素の方が大きい組（順序が逆になっている組）」の数と同じであることと，
解答群の誤りの選択肢が，それぞれの誤解から出る値であることを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def sort_count(values, trace=False, strict=True):
    """擬似言語の sortCount を書き直したもの。(count, ずらしが1回以上あった i の数) を返す"""
    data = Array(values)
    n = data.length
    count = 0
    moved_keys = 0
    for i in range(2, n + 1):
        key = data[i]
        j = i - 1
        before = count
        # and は左から調べ，j ≧ 1 が偽なら data[j] は読まない
        while j >= 1 and ((data[j] > key) if strict else (data[j] >= key)):
            data[j + 1] = data[j]
            count += 1
            j -= 1
        data[j + 1] = key
        if count > before:
            moved_keys += 1
        if trace:
            emit([i, key, count - before, count, "{" + ", ".join(str(v) for v in data) + "}"])
    assert data.to_list() == sorted(values)
    return count, moved_keys


DATA = [3, 5, 1, 2, 6, 1, 3]
answer, moved_keys = sort_count(DATA, trace=True)
assert answer == 10
# 順序が逆になっている組（前の要素の方が大きい組）の数と同じ
assert answer == sum(1 for p in range(len(DATA)) for q in range(p + 1, len(DATA)) if DATA[p] > DATA[q])

CHOICES = {"ア": 2, "イ": 4, "ウ": 6, "エ": 8, "オ": 10, "カ": 12}
assert [k for k, v in CHOICES.items() if v == answer] == ["オ"]
# ア：隣り合う要素で順序が逆になっている所の数だけを数えた
assert sum(1 for p in range(len(DATA) - 1) if DATA[p] > DATA[p + 1]) == CHOICES["ア"]
# イ：ずらしが起きた i の数（前へ動いた要素の数）を数えた
assert moved_keys == CHOICES["イ"]
# ウ：for の繰返しの回数（要素数 − 1）
assert len(DATA) - 1 == CHOICES["ウ"]
# エ：最後の要素（i ＝ 7）を挿入する分を数え忘れた（6個めまでの 8 回）
assert sort_count(DATA[:6])[0] == CHOICES["エ"]
# カ：等しい値の要素もずらす（data[j] ≧ key）と考えた
assert sort_count(DATA, strict=False)[0] == CHOICES["カ"]
