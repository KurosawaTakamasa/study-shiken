"""
alg-0151（チェイン法のハッシュ表〈配列で表したリスト〉）のトレース表を作るプログラム。
手続 add の空欄 a に正解（nxt[used] ← head[h]）を入れて手続 test を動かし，
add の1回ごとと，find でリストの要素を1つ調べるごとに，トレース表の1行を JSON の配列で出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod

M = 5


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def run(link, trace=False):
    """
    link：空欄 a の処理（"head" なら nxt[used] ← head[h]，"zero" なら nxt[used] ← 0）
    戻り値：test の最後に出力する cmp の値
    """
    head = Array([0] * M)
    keys = Array([0] * 10)
    nxt = Array([0] * 10)
    used = 0
    cmp = 0

    def add(k):
        nonlocal used
        h = mod(k, M) + 1
        used += 1
        keys[used] = k
        if link == "head":
            nxt[used] = head[h]
        else:
            nxt[used] = 0
        head[h] = used
        if trace:
            emit([f"add({k})", h, f"used ＝ {used}", f"keys[{used}] ＝ {k}，nxt[{used}] ＝ {nxt[used]}", f"head[{h}] ＝ {used}"])

    def find(k):
        nonlocal cmp
        h = mod(k, M) + 1
        p = head[h]
        while p != 0:
            cmp += 1
            if trace:
                hit = keys[p] == k
                emit([f"find({k})", h, f"p ＝ {p}", f"keys[{p}] ＝ {keys[p]}" + ("：一致" if hit else ""), f"cmp ＝ {cmp}"])
            if keys[p] == k:
                return p
            p = nxt[p]
        if trace:
            emit([f"find({k})", h, "p ＝ 0", "リストの終わり：0 を返す", f"cmp ＝ {cmp}"])
        return 0

    for k in [12, 7, 22, 3, 17, 8]:
        add(k)
    find(7)
    find(13)
    return cmp


assert run("head", trace=True) == 5

CHOICES = {
    "ア": ("nxt[used] ← head[h]", 4),
    "イ": ("nxt[used] ← head[h]", 5),
    "ウ": ("nxt[used] ← head[h]", 6),
    "エ": ("nxt[used] ← 0", 2),
    "オ": ("nxt[used] ← 0", 5),
}
LINK = {"nxt[used] ← head[h]": "head", "nxt[used] ← 0": "zero"}


def correct_lists(link):
    """add を終えた後に，全てのキーが find で見つかるか（＝リストがつながっているか）"""
    head = Array([0] * M)
    keys = Array([0] * 10)
    nxt = Array([0] * 10)
    used = 0
    for k in [12, 7, 22, 3, 17, 8]:
        h = mod(k, M) + 1
        used += 1
        keys[used] = k
        nxt[used] = head[h] if link == "head" else 0
        head[h] = used
    for k in [12, 7, 22, 3, 17, 8]:
        p = head[mod(k, M) + 1]
        while p != 0 and keys[p] != k:
            p = nxt[p]
        if p == 0:
            return False
    return True


assert [c for c, (a, b) in CHOICES.items() if correct_lists(LINK[a]) and run(LINK[a]) == b] == ["イ"]
