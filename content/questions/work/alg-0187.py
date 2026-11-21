"""
alg-0187（補助のスタックだけを使ってスタックの中身を整列する）のトレース表を作るプログラム。
空欄 a に正解（tmp[tmpの要素数] > x）を入れて sortBoxes({30, 10, 40, 10, 20}) を動かし，
src から1個取り出して tmp に積むたびに，取り出した x・tmp から src へ戻した箱・moves・
積んだ後の tmp と src を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文どおりの結果になることと，
誤りの選択肢が，よくある取り違えの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

LIMIT = 1000  # 繰返しが終わらない場合を見つけるための上限


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "tmp[tmpの要素数] < x": lambda top, x: top < x,
    "tmp[tmpの要素数] > x": lambda top, x: top > x,
    "tmp[tmpの要素数] ≧ x": lambda top, x: top >= x,
}


def show(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def sort_boxes(values, a="tmp[tmpの要素数] > x", trace=False):
    """戻り値は (tmp の並び, moves)。繰返しが終わらないときは (None, None)"""
    src = Array(values)
    tmp = Array([])
    moves = 0
    while src.length > 0:
        x = src[src.length]
        src.remove_last()
        back = []
        while tmp.length > 0 and COND[a](tmp[tmp.length], x):
            src.append(tmp[tmp.length])
            back.append(tmp[tmp.length])
            tmp.remove_last()
            moves += 1
            if moves > LIMIT:
                return None, None
        tmp.append(x)
        if trace:
            emit([x, "，".join(str(v) for v in back) if back else "なし", moves, show(tmp), show(src)])
    return tmp.to_list(), moves


DATA = [30, 10, 40, 10, 20]
result, moves = sort_boxes(DATA, trace=True)
assert result == sorted(DATA) and moves == 4

# 「<」では，下から重い順（降順）になってしまう。戻した回数は 5
r_lt, m_lt = sort_boxes(DATA, "tmp[tmpの要素数] < x")
assert r_lt == sorted(DATA, reverse=True) and m_lt == 5
# 「≧」では，同じ重さの箱を互いに戻し合って，繰返しが終わらない
assert sort_boxes(DATA, "tmp[tmpの要素数] ≧ x") == (None, None)


def moves_if_equal_once(values):
    """「同じ重さの箱も1回だけ戻す」と数えた場合の回数（誤りの選択肢の 5 の出どころ）"""
    _, m = sort_boxes(values)
    # 同じ重さの箱の上に積む場面（x と tmp の一番上が等しい）が1回あり，そこで1回多く数える
    src, tmp, extra = list(values), [], 0
    while src:
        x = src.pop()
        while tmp and tmp[-1] > x:
            src.append(tmp.pop())
        if tmp and tmp[-1] == x:
            extra += 1
        tmp.append(x)
    return m + extra


assert moves_if_equal_once(DATA) == 5

CHOICES = {
    "ア": ("tmp[tmpの要素数] < x", 4),
    "イ": ("tmp[tmpの要素数] < x", 5),
    "ウ": ("tmp[tmpの要素数] > x", 4),
    "エ": ("tmp[tmpの要素数] > x", 5),
    "オ": ("tmp[tmpの要素数] ≧ x", 4),
    "カ": ("tmp[tmpの要素数] ≧ x", 5),
}
ok = []
for key, (a, b) in CHOICES.items():
    r, m = sort_boxes(DATA, a)
    if r == sorted(DATA) and m == b:
        ok.append(key)
assert ok == ["ウ"]
# ほかのデータでも，正解の条件だけが昇順に整列できる
for values in ([5, 4, 3, 2, 1], [1, 2, 3, 4, 5], [2, 2, 1, 3, 1], [7], [4, 4, 4]):
    assert sort_boxes(values)[0] == sorted(values)
