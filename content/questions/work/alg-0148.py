"""
alg-0148（"." で区切ったバージョン番号の比較）のトレース表を作るプログラム。
compareVersion("2.010", "2.10.0.1") を動かし，外側の繰返しの1回ごとに，
読み取った部分の文字，x，y，比べた結果，繰返しの終わりの i と j を出力する。
あわせて，空欄 a の候補ごとにプログラムを動かし，正解の組合せだけが条件を満たすことを確かめる。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


CANDS = {
    "and": lambda i, j, v, w: i <= len(v) and j <= len(w),
    "or": lambda i, j, v, w: i <= len(v) or j <= len(w),
}


def char_at(s, k):
    """s の k 文字目の文字（1から数える。範囲の外はエラー）"""
    if k < 1 or k > len(s):
        raise PseudoIndexError(f"{k} 文字目はありません")
    return s[k - 1]


def to_int(c):
    """数字1文字を整数にする（問題文の関数 toInt）"""
    assert c in "0123456789"
    return ord(c) - ord("0")


def compare_version(v, w, a, trace=False):
    i = 1
    j = 1
    rnd = 0
    while a(i, j, v, w):
        rnd += 1
        x = 0
        part_v = ""
        while i <= len(v):
            if char_at(v, i) == ".":
                break
            x = x * 10 + to_int(char_at(v, i))
            part_v += char_at(v, i)
            i += 1
        y = 0
        part_w = ""
        while j <= len(w):
            if char_at(w, j) == ".":
                break
            y = y * 10 + to_int(char_at(w, j))
            part_w += char_at(w, j)
            j += 1
        if x > y:
            res = 1
        elif x < y:
            res = -1
        else:
            res = None
        if trace:
            out([rnd, f"\"{part_v}\"" if part_v else "（なし）", f"\"{part_w}\"" if part_w else "（なし）", x, y,
                 "x ＝ y" if res is None else ("x > y：return 1" if res == 1 else "x < y：return −1"),
                 i + 1 if res is None else "−", j + 1 if res is None else "−"])
        if res is not None:
            return res
        i += 1
        j += 1
    return 0


def reference(v, w):
    """問題文の説明どおりの結果（足りない部分は 0 とみなして，部分ごとに整数として比べる）"""
    a = [int(t) for t in v.split(".")]
    b = [int(t) for t in w.split(".")]
    n = max(len(a), len(b))
    a += [0] * (n - len(a))
    b += [0] * (n - len(b))
    return (a > b) - (a < b)


target = ("2.010", "2.10.0.1")
result = compare_version(*target, CANDS["or"], trace=True)
assert result == -1

tests = [target, ("1.2", "1.10"), ("1.0", "1"), ("1", "1.0.1"), ("3.4.5", "3.4"), ("0.9", "0.10"), ("7", "7")]
good_a = [k for k, f in CANDS.items() if all(compare_version(v, w, f) == reference(v, w) for v, w in tests)]
assert good_a == ["or"], good_a
assert compare_version(*target, CANDS["and"]) == 0

choices = {"ア": ("and", 0), "イ": ("and", -1), "ウ": ("or", -1), "エ": ("or", 0)}
ok = [k for k, (a, b) in choices.items() if a in good_a and compare_version(*target, CANDS[a]) == b]
assert ok == ["ウ"], ok
