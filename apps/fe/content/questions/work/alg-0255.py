"""
alg-0255（規則に従って伸びていく文字列の k 文字目を，文字列を作らずに長さから求める再帰）のトレース表を作るプログラム。
空欄 a に正解（n − 2, k − len[n − 1]）を入れて charAt(6, 18) を動かし，呼び出された順に，
何回目の呼出しか，引数 n・k，その呼出しの戻り値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，実際に置き換えて作った文字列と全ての位置で一致し，
かつ b・c の値とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 大域変数 len（要素番号は 0 から始まる。len[g] は g 世代目の文字列の長さ）
LEN = Array([1, 2, 3, 5, 8, 13, 21], base=0)

ARGS = {
    "n − 2, k − len[n − 1]": lambda n, k: (n - 2, k - LEN[n - 1]),
    "n − 2, k − len[n − 2]": lambda n, k: (n - 2, k - LEN[n - 2]),
    "n − 1, k − len[n − 2]": lambda n, k: (n - 1, k - LEN[n - 2]),
}


def char_at(n, k, a, calls, swap=False):
    """擬似言語の charAt を書き直したもの。calls に [n, k, 戻り値] を呼び出した順に記録する。
    swap=True は，1世代目を "BA" と取り違えた（n が 1 のときの戻り値を逆にした）場合"""
    row = [n, k, None]
    calls.append(row)
    if n == 0:
        r = "A"
    elif n == 1:
        r = ("B" if k == 1 else "A") if swap else ("A" if k == 1 else "B")
    elif k <= LEN[n - 1]:
        r = char_at(n - 1, k, a, calls, swap)
    else:
        r = char_at(*ARGS[a](n, k), a, calls, swap)
    row[2] = r
    return r


calls = []
assert char_at(6, 18, "n − 2, k − len[n − 1]", calls) == "B"
for i, (n, k, r) in enumerate(calls, start=1):
    emit([i, n, k, r])


def generate(n):
    """規則どおりに置き換えて n 世代目の文字列を実際に作る（確かめ用の別の方法）"""
    s = "A"
    for _ in range(n):
        s = "".join("AB" if c == "A" else "A" for c in s)
    return s


def safe(n, k, a, swap=False):
    calls = []
    try:
        return char_at(n, k, a, calls, swap), len(calls)
    except (PseudoIndexError, RecursionError):
        return "error", len(calls)


def always_correct(a):
    for n in range(0, 7):
        s = generate(n)
        assert len(s) == LEN[n]
        for k in range(1, len(s) + 1):
            if safe(n, k, a)[0] != s[k - 1]:
                return False
    return True


CHOICES = {
    "ア": ("n − 2, k − len[n − 2]", "A", 4),
    "イ": ("n − 2, k − len[n − 2]", "B", 4),
    "ウ": ("n − 1, k − len[n − 2]", "B", 6),
    "エ": ("n − 2, k − len[n − 1]", "B", 3),
    "オ": ("n − 2, k − len[n − 1]", "B", 4),
    "カ": ("n − 2, k − len[n − 1]", "A", 4),
}


def ok(a, b, c):
    return always_correct(a) and safe(6, 18, a) == (b, c)


assert [s for s, v in CHOICES.items() if ok(*v)] == ["オ"]
# 誤りの選択肢の b・c が，それぞれの誤解から出る値であることを確かめる
assert safe(6, 18, "n − 2, k − len[n − 2]") == ("A", 4)  # ア：引く長さの取り違え
assert safe(6, 18, "n − 1, k − len[n − 2]") == ("B", 6)  # ウ：世代を1ずつしか下げない（この例では文字が合うが，呼出しが増える）
assert safe(6, 3, "n − 1, k − len[n − 2]")[0] != generate(6)[2]  # ウ：ほかの位置では文字が合わない
assert safe(6, 18, "n − 2, k − len[n − 1]", swap=True) == ("A", 4)  # カ：1世代目の文字の取り違え
assert not always_correct("n − 1, k − len[n − 2]")
assert not always_correct("n − 2, k − len[n − 2]")
