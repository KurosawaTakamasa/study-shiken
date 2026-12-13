"""
alg-0288（2分探索木に値を順に挿入したときの木の形と高さ）のトレース表を作るプログラム。
insert を 40，20，60，10，30，50，30，35，70，37 の順に呼び出し，1回ごとの
「節の番号 k・値 x・親の節の番号・親のどちら側か・その節の段」をトレース表の1行として出力します。
あわせて，空欄 a に正解（0）を入れた height(1) が 6 になること，葉の数が 4 であること，
誤りの選択肢が次の考え方から出る値であることを assert で確かめます。
  ア：a を −1 にしたときの戻り値（枝の数になる）と，正しい葉の数
  イ：a を −1 にしたのに，戻り値は段の数のままと考えた
  ウ：同じ値を左の部分木に入れると考えたときの木（高さ 5，葉 5）
  エ：葉の数を，子が1つだけの節と取り違えるなどして 3 と数えた
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

VALUES = [40, 20, 60, 10, 30, 50, 30, 35, 70, 37]


def build(equal_goes_left=False, trace=False):
    """擬似言語の insert を書き直したもの。（val，left，right）を返す。
    equal_goes_left=True は「同じ値は左へ進む」と読み誤ったときの木を作るためのもの"""
    val, left, right = Array([]), Array([]), Array([])
    level = {}

    def goes_left(x, v):
        return x <= v if equal_goes_left else x < v

    for x in VALUES:
        val.append(x)
        left.append(0)
        right.append(0)
        k = val.length
        row = [str(k), str(x), "−", "−", "1"]
        level[k] = 1
        if k > 1:
            p = 1
            q = 0
            while p != 0:
                q = p
                if goes_left(x, val[p]):
                    p = left[p]
                else:
                    p = right[p]
            if goes_left(x, val[q]):
                left[q] = k
                side = "左"
            else:
                right[q] = k
                side = "右"
            level[k] = level[q] + 1
            row = [str(k), str(x), str(q), side, str(level[k])]
        if trace:
            print(json.dumps(row, ensure_ascii=False))
    return val, left, right


def height(p, left, right, a):
    """擬似言語の height を書き直したもの。a は p = 0 のときに返す値"""
    if p == 0:
        return a
    hl = height(left[p], left, right, a)
    hr = height(right[p], left, right, a)
    if hl > hr:
        return hl + 1
    return hr + 1


def leaves(left, right):
    return sum(1 for k in range(1, left.length + 1) if left[k] == 0 and right[k] == 0)


val, left, right = build(trace=True)
assert height(1, left, right, 0) == 6  # 根から最も深い葉までの節の数（段の数）
assert height(1, left, right, -1) == 5  # a を −1 にすると枝の数になる
assert leaves(left, right) == 4
assert sorted(val[k] for k in range(1, 11) if left[k] == 0 and right[k] == 0) == [10, 37, 50, 70]

# ウ：同じ値を左へ入れると考えたときの木
val2, left2, right2 = build(equal_goes_left=True)
assert (height(1, left2, right2, 0), leaves(left2, right2)) == (5, 5)

CHOICES = {
    "ア": (-1, 5, 4),
    "イ": (-1, 6, 4),
    "ウ": (0, 5, 5),
    "エ": (0, 6, 3),
    "オ": (0, 6, 4),
}
# 「根だけの木の高さは 1」という定義に合う a は 0 だけ
ok = [k for k, (a, b, c) in CHOICES.items() if a == 0 and (height(1, left, right, a), leaves(left, right)) == (b, c)]
assert ok == ["オ"]
