"""
alg-0155（スタックを使ったスパン〈さかのぼって連続する日数〉の計算）のトレース表を作るプログラム。
関数 span の空欄 a に正解（price[st[stの要素数]] ≦ price[i]）を入れて span({30, 25, 28, 28, 32, 27, 29}) を動かし，
for の繰返しの1回ごとに，i・price[i]・取り除いた要素番号・処理後のスタック・result[i] を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

PRICE = [30, 25, 28, 28, 32, 27, 29]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(values):
    return "{" + ", ".join(str(v) for v in values) + "}"


def span(price, cond, trace=False):
    n = price.length
    result = Array([0] * n)
    st = Array([])
    for i in range(1, n + 1):
        removed = []
        # and は，左側が偽なら右側を評価しない（問題文の注記どおり）
        while st.length > 0 and cond(price[st[st.length]], price[i]):
            removed.append(st[st.length])
            st.remove_last()
        if st.length == 0:
            result[i] = i
        else:
            result[i] = i - st[st.length]
        st.append(i)
        if trace:
            emit([i, price[i], "，".join(str(v) for v in removed) if removed else "なし", fmt(st), result[i]])
    return result


CONDS = {
    "price[st[stの要素数]] ≦ price[i]": lambda top, x: top <= x,
    "price[st[stの要素数]] < price[i]": lambda top, x: top < x,
}

assert span(Array(PRICE), CONDS["price[st[stの要素数]] ≦ price[i]"], trace=True) == [1, 1, 2, 3, 5, 1, 2]

CHOICES = {
    "ア": ("price[st[stの要素数]] < price[i]", "{1, 1, 2, 1, 5, 1, 2}"),
    "イ": ("price[st[stの要素数]] < price[i]", "{1, 1, 2, 3, 5, 1, 2}"),
    "ウ": ("price[st[stの要素数]] ≦ price[i]", "{1, 1, 2, 3, 5, 1, 2}"),
    "エ": ("price[st[stの要素数]] ≦ price[i]", "{1, 1, 2, 1, 5, 1, 2}"),
    "オ": ("price[st[stの要素数]] ≦ price[i]", "{1, 2, 3, 4, 5, 2, 3}"),
}


def brute(price):
    """定義どおりに，その日からさかのぼって数えたスパン"""
    res = []
    for i in range(len(price)):
        j = i
        while j >= 0 and price[j] <= price[i]:
            j -= 1
        res.append(i - j)
    return res


def ok(a, b):
    # 条件1：いろいろな値の並びで，定義どおりのスパンになる
    for p in (PRICE, [5, 5, 5, 5], [1, 2, 3, 4], [4, 3, 2, 1], [3, 1, 3, 2, 3, 1, 4]):
        if span(Array(p), CONDS[a]).to_list() != brute(p):
            return False
    # 条件2：span({30, 25, 28, 28, 32, 27, 29}) の戻り値が b
    return fmt(span(Array(PRICE), CONDS[a])) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
