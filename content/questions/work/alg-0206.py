"""
alg-0206（照合に失敗したとき，文章側の末尾の文字で決まる幅だけずらす文字列の探索）のトレース表を作るプログラム。
空欄 a に正解（m − i）を入れて search("sakurasakusakana", "sakana") を動かし，
外側の while の繰返しごとに，pos・照合した文章の部分・文字を比較した回数・照合の結果・
パターンの末尾に対応する文章の文字・ずらし幅を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，
  ・関数として正しく動く（Python の str.find と同じ位置を返す）
  ・問題文の例で，pos の値の列が一致する
の両方を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "m − i": lambda m, i: m - i,
    "m − i − 1": lambda m, i: m - i - 1,
    "i": lambda m, i: i,
}


class Endless(Exception):
    """繰返しが終わらない（ずらし幅が 0 になった）"""


def idx(c):
    """英小文字がアルファベットの何番目か（a は 1，z は 26）"""
    return ord(c) - ord("a") + 1


def ch(s, k):
    """s の k 文字目の文字（1から数える。範囲の外はエラー）"""
    if k < 1 or k > len(s):
        raise IndexError(k)
    return s[k - 1]


def search(text, pat, a="m − i", mode="end", seq=None, trace=False):
    """
    問題文のプログラム。
    mode … "end"：パターンの末尾に対応する文章の文字で表を引く（問題文のとおり）
           "one"：常に 1 文字ずらす（誤りの選択肢の確かめ用）
           "mismatch"：一致しなかった位置の文章の文字で表を引く（同上）
    seq … 外側の while の繰返しが始まるたびの pos を記録するリスト
    """
    n = len(text)
    m = len(pat)
    shift = Array.of_length(26, m)
    for i in range(1, m):
        shift[idx(ch(pat, i))] = A[a](m, i)
    pos = 1
    loops = 0
    while pos <= n - m + 1:
        loops += 1
        if loops > 1000:
            raise Endless()
        if seq is not None:
            seq.append(pos)
        j = m
        compared = 0
        while j >= 1:
            compared += 1
            if ch(text, pos + j - 1) != ch(pat, j):
                break
            j = j - 1
        if j == 0:
            if trace:
                emit([pos, text[pos - 1:pos - 1 + m], compared, "全て一致（pos を返す）", "−", "−"])
            return pos
        if mode == "end":
            c = ch(text, pos + m - 1)
            d = shift[idx(c)]
        elif mode == "one":
            c, d = "", 1
        else:
            c = ch(text, pos + j - 1)
            d = shift[idx(c)]
        if trace:
            emit([pos, text[pos - 1:pos - 1 + m], compared, f"パターンの {j} 文字目で不一致", c, d])
        pos = pos + d
    return 0


TEXT, PAT = "sakurasakusakana", "sakana"


def seq_of(a, mode="end"):
    seq = []
    try:
        r = search(TEXT, PAT, a, mode, seq)
    except Endless:
        return "終わらない", seq[:6]
    return r, seq


def join(seq):
    return "，".join(str(v) for v in seq)


assert search(TEXT, PAT, trace=True) == 11

rng = random.Random(206)
CASES = [(TEXT, PAT)]
for _ in range(3000):
    t = "".join(rng.choice("abc") for _ in range(rng.randint(1, 14)))
    p = "".join(rng.choice("abc") for _ in range(rng.randint(1, 4)))
    CASES.append((t, p))


def works(a):
    """空欄 a に入れた式で，関数が全ての場合に正しい位置を返すか"""
    for t, p in CASES:
        try:
            if search(t, p, a) != t.find(p) + 1:
                return False
        except Endless:
            return False
    return True


CHOICES = {
    "ア": ("m − i", "1，2，3，4，5，6，7，8，9，10，11"),
    "イ": ("m − i", "1，3，5，11"),
    "ウ": ("m − i", "1，7"),
    "エ": ("i", "1，3，5，11"),
    "オ": ("m − i − 1", "1，2，6，10"),
}


def ok(a, b):
    r, seq = seq_of(a)
    return works(a) and r == 11 and join(seq) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
assert works("m − i") and not works("i") and not works("m − i − 1")
# 誤りの選択肢の根拠（解説の choiceNotes）
assert seq_of("m − i", "one") == (11, list(range(1, 12)))  # ア：常に1文字ずらす場合
assert seq_of("m − i", "mismatch") == (0, [1, 7])  # ウ：不一致になった位置の文字で表を引くと，見つからない
assert seq_of("i") == (11, [1, 5, 11])  # エ：この例では偶然見つかるが，pos の列が違う
assert search("aabc", "abc", "i") == 0 and search("aabc", "abc") == 2  # エ：見逃す例（正しくは 2）
r, seq = seq_of("m − i − 1")
assert r == "終わらない" and seq[:5] == [1, 2, 6, 10, 10]  # オ：ずらし幅が 0 になり，pos が 10 のまま進まない
# ずらし幅の表（解説の根拠）
m = len(PAT)
table = {c: m for c in "abcdefghijklmnopqrstuvwxyz"}
for i in range(1, m):
    table[PAT[i - 1]] = m - i
assert (table["s"], table["a"], table["k"], table["n"], table["u"], table["r"]) == (5, 2, 3, 1, 6, 6)
