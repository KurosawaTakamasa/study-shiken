"""
alg-0175（整数を，ある値以下の正の整数の和に分ける方法の数を求める再帰関数）のトレース表を作るプログラム。
空欄 a，b に正解（n − m, m　と　n, m − 1）を入れて count(4, 2) を動かし，
関数が呼び出されるたびに，呼出しの深さ・n・m・戻り値を，呼出しの順（戻り値はその呼出しが終わったときの値）に
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての分け方を数え上げた結果と一致することを assert で確かめます（print はしません）。
"""
import json
import sys

sys.setrecursionlimit(10000)


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "n − m, m": lambda n, m: (n - m, m),
    "n − m, m − 1": lambda n, m: (n - m, m - 1),
    "n − 1, m": lambda n, m: (n - 1, m),
}
B = {
    "n, m − 1": lambda n, m: (n, m - 1),
    "n − 1, m − 1": lambda n, m: (n - 1, m - 1),
}


class TooDeep(Exception):
    pass


def count(n, m, a, b, rows=None, depth=1, budget=None):
    if budget is not None:
        budget[0] += 1
        if budget[0] > 20000:
            raise TooDeep()
    idx = None
    if rows is not None:
        rows.append([depth, n, m, None])
        idx = len(rows) - 1
    if n == 0:
        r = 1
    elif m == 0:
        r = 0
    elif m > n:
        r = count(n, n, a, b, rows, depth + 1, budget)
    else:
        r = count(*A[a](n, m), a, b, rows, depth + 1, budget) + count(*B[b](n, m), a, b, rows, depth + 1, budget)
    if rows is not None:
        rows[idx][3] = r
    return r


def brute(n, m):
    """m 以下の正の整数を大きい順に並べた分け方を全て作って数える（確かめ用の別の方法）"""
    def go(rest, mx):
        if rest == 0:
            return 1
        return sum(go(rest - k, k) for k in range(1, min(rest, mx) + 1))
    return go(n, m)


def safe(n, m, a, b):
    try:
        return count(n, m, a, b, budget=[0])
    except (TooDeep, RecursionError):
        return "終わらない"


CHOICES = {
    "ア": ("n − m, m", "n, m − 1"),
    "イ": ("n − m, m − 1", "n, m − 1"),
    "ウ": ("n − m, m", "n − 1, m − 1"),
    "エ": ("n − 1, m", "n, m − 1"),
    "オ": ("n − m, m − 1", "n − 1, m − 1"),
}


def ok(a, b):
    return all(safe(n, m, a, b) == brute(n, m) for n in range(0, 11) for m in range(1, 11))


if __name__ == "__main__":
    rows = []
    assert count(4, 2, "n − m, m", "n, m − 1", rows) == 3
    for row in rows:
        emit(row)
    assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
    # 問題文の例 count(4, 4) ＝ 5（4，3+1，2+2，2+1+1，1+1+1+1）
    assert count(4, 4, "n − m, m", "n, m − 1") == 5
