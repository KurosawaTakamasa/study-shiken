"""
alg-0200（4桁の数の桁を並べ替えて作る最大の数と最小の数の差を繰り返す操作）のトレース表を作るプログラム。
空欄 a，b に正解（d[5 − i]　と　d[i]）を入れて countSteps(3524) を動かし，
while の1回ごとに，その回の初めの n・昇順に並べた d・big・small・新しい n・count を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，別の方法で求めた回数と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 空欄 a，b：昇順に並べた d のうち，i 回目に使う要素の番号
IDX = {
    "d[i]": lambda i: i,
    "d[5 − i]": lambda i: 5 - i,
    "d[4 − i]": lambda i: 4 - i,
}


def sort_asc(d):
    """問題文で与える手続 sortAsc（配列の要素を昇順に並べ替える）"""
    vals = sorted(d.to_list())
    for i in range(1, d.length + 1):
        d[i] = vals[i - 1]


def steps(n, a, b, trace=False):
    d = Array([0, 0, 0, 0])
    count = 0
    while n != 6174:
        start = n
        t = n
        for i in range(1, 5):
            d[i] = mod(t, 10)
            t = div(t, 10)
        sort_asc(d)
        big = 0
        small = 0
        for i in range(1, 5):
            big = big * 10 + d[IDX[a](i)]
            small = small * 10 + d[IDX[b](i)]
        n = big - small
        count = count + 1
        if trace:
            emit([count, start, "{" + ", ".join(str(v) for v in d) + "}", big, small, n])
        if count > 50:
            return "終わらない"
    return count


def expected(n):
    """確かめ用の別の方法：4桁の文字列にして並べ替える（上位の 0 を補う）"""
    count = 0
    while n != 6174:
        s = sorted(f"{n:04d}")
        n = int("".join(reversed(s))) - int("".join(s))
        count += 1
    return count


def safe(n, a, b):
    try:
        return steps(n, a, b)
    except PseudoIndexError:
        return "エラー"


def works(a, b):
    """1000〜9999 のうち，全ての桁が同じ数を除いた全ての数で，回数が合うか"""
    return all(safe(n, a, b) == expected(n) for n in range(1000, 10000) if n % 1111 != 0)


if __name__ == "__main__":
    C = steps(3524, "d[5 − i]", "d[i]", trace=True)
    assert C == 3 == expected(3524)

    CHOICES = {
        "ア": ("d[i]", "d[5 − i]", 3),
        "イ": ("d[4 − i]", "d[i]", 3),
        "ウ": ("d[5 − i]", "d[i]", 2),
        "エ": ("d[5 − i]", "d[i]", 3),
        "オ": ("d[5 − i]", "d[i]", 4),
    }
    assert [k for k, (a, b, c) in CHOICES.items() if works(a, b) and c == C] == ["エ"]
    assert safe(3524, "d[i]", "d[5 − i]") == "終わらない"  # 小さい数から大きい数を引くので，n が負になり 6174 にならない
    assert safe(3524, "d[4 − i]", "d[i]") == "エラー"  # i ＝ 4 のとき d[0] を参照する
    # 途中で3桁の数になる場合（2111 → 999 → 8991 → 8082 → 8532 → 6174）：999 を 0999 として扱えているか
    assert steps(2111, "d[5 − i]", "d[i]") == 5 == expected(2111)
    # 問題文の例：8082 → 8820 − 0288 ＝ 8532
    assert steps(8082, "d[5 − i]", "d[i]") == 2
