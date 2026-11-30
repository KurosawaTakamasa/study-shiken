"""
alg-0272（「最初の子」と「次の兄弟」で表したフォルダの木で，フォルダの中のファイルの数を合計する再帰関数）の
トレース表を作るプログラム。
空欄 a・b に正解（firstChild[k]，nextSibling[c]）を入れて totalFiles(2) を動かし，
totalFiles が値を返すごとの k，files[k]，戻り値をトレース表の1行として出力します（値を返した順）。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数の木で「各フォルダの下にある全てのフォルダの
ファイルの数の合計」と一致し，かつ c の値とも合うことを assert で確かめます。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

A_FIRST = "firstChild[k]"
A_NEXT = "nextSibling[k]"
B_FIRST = "firstChild[c]"
B_NEXT = "nextSibling[c]"


class Endless(Exception):
    """繰返しや再帰呼出しが終わらないことを表す"""


def total(files, first, nxt, k, a, b, trace=False, depth=0):
    """擬似言語の totalFiles を書き直したもの"""
    if depth > 100:
        raise Endless()
    s = files[k]
    c = first[k] if a == A_FIRST else nxt[k]
    steps = 0
    while c != 0:
        steps += 1
        if steps > 100:
            raise Endless()
        s = s + total(files, first, nxt, c, a, b, trace, depth + 1)
        c = first[c] if b == B_FIRST else nxt[c]
    if trace:
        print(json.dumps([str(k), str(files[k]), str(s)], ensure_ascii=False))
    return s


# 表1のフォルダ（1 が根。1 の子は 2，3，4，2 の子は 5，6，3 の子は 7，5 の子は 8）
FILES = Array([2, 3, 1, 4, 5, 2, 6, 3])
FIRST = Array([2, 5, 7, 0, 8, 0, 0, 0])
NEXT = Array([0, 3, 4, 0, 6, 0, 0, 0])
assert total(FILES, FIRST, NEXT, 2, A_FIRST, B_NEXT, trace=True) == 13


def random_tree(rnd, n):
    """親を決めて木を作り，firstChild・nextSibling の配列と，各節の子の一覧を返す"""
    children = {v: [] for v in range(1, n + 1)}
    for v in range(2, n + 1):
        children[rnd.randint(1, v - 1)].append(v)
    first = Array.of_length(n, 0)
    nxt = Array.of_length(n, 0)
    for v, ch in children.items():
        if ch:
            first[v] = ch[0]
        for x, y in zip(ch, ch[1:]):
            nxt[x] = y
    return first, nxt, children


def brute(files, children, k):
    """子の一覧を使って，k とその下にある全てのフォルダのファイルの数を合計する（確かめ用の別の方法）"""
    return files[k] + sum(brute(files, children, c) for c in children[k])


def always_correct(a, b):
    rnd = random.Random(20261130)
    for _ in range(200):
        n = rnd.randint(1, 10)
        first, nxt, children = random_tree(rnd, n)
        files = Array([rnd.randint(0, 9) for _ in range(n)])
        for k in range(1, n + 1):
            try:
                if total(files, first, nxt, k, a, b) != brute(files, children, k):
                    return False
            except Endless:
                return False
    return True


CHOICES = {
    "ア": (A_NEXT, B_FIRST, 14),
    "イ": (A_NEXT, B_NEXT, 12),
    "ウ": (A_FIRST, B_FIRST, 14),
    "エ": (A_FIRST, B_NEXT, 10),
    "オ": (A_FIRST, B_NEXT, 13),
}


def ok(a, b, c):
    return always_correct(a, b) and total(FILES, FIRST, NEXT, 2, a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["オ"]
# 誤りの選択肢の c が，その a・b で動かしたときの値であることを確かめる（エは，2 自身のファイルを数え忘れた値）
assert total(FILES, FIRST, NEXT, 2, A_NEXT, B_FIRST) == 14
assert total(FILES, FIRST, NEXT, 2, A_NEXT, B_NEXT) == 12
assert total(FILES, FIRST, NEXT, 2, A_FIRST, B_FIRST) == 14
assert total(FILES, FIRST, NEXT, 2, A_FIRST, B_NEXT) - FILES[2] == 10
