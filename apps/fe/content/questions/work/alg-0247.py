"""
alg-0247（途中から同じ要素を共有する二つの単方向リストの，合流する要素の探索）のトレース表を作るプログラム。
空欄 a，b に正解（lenP − lenQ，p と q が同じ要素を参照している）を入れて，
路線 P（山手 → 緑町 → 本町 → 栄 → 中央 → 港）と路線 Q（本町 → 宮前 → 中央 → 港。中央から先は P と同じ要素）について
関数 findJoin を動かし，参照を進めるたびに，処理・p と q が参照する駅・moves を，トレース表の1行として出力します。
あわせて，いろいろなリストで正しく合流の要素を返すこと，誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, name):
        self.name = name
        self.next = None


def chain(names, tail=None):
    """names の順につないだリストを作り，最後の要素の next を tail にする。先頭の要素の参照を返す"""
    head = tail
    for n in reversed(names):
        e = ListElement(n)
        e.next = head
        head = e
    return head


def count(e):
    c = 0
    while e is not None:
        c += 1
        e = e.next
    return c


def nm(e):
    return "未定義" if e is None else e.name


A_INIT = {"lenP − lenQ": lambda lp, lq: lp - lq, "lenQ − lenP": lambda lp, lq: lq - lp, "0": lambda lp, lq: 0}
B_COND = {
    "p と q が同じ要素を参照している": lambda p, q: p is q,
    "p.name と q.name が等しい": lambda p, q: p.name == q.name,
}


def find_join(p, q, a="lenP − lenQ", b="p と q が同じ要素を参照している", trace=False):
    """戻り値は（返す要素, moves）"""
    moves = 0
    len_p = count(p)
    len_q = count(q)
    d = A_INIT[a](len_p, len_q)
    if trace:
        emit(["開始", nm(p), nm(q), moves])
    while d > 0:
        p = p.next
        d -= 1
        moves += 1
        if trace:
            emit(["p だけ進める", nm(p), nm(q), moves])
    while d < 0:
        q = q.next
        d += 1
        moves += 1
        if trace:
            emit(["q だけ進める", nm(p), nm(q), moves])
    while p is not None and q is not None:
        if B_COND[b](p, q):
            return p, moves
        p = p.next
        q = q.next
        moves += 2
        if trace:
            emit(["両方を進める", nm(p), nm(q), moves])
    return None, moves


def example():
    shared = chain(["中央", "港"])
    p = chain(["山手", "緑町", "本町", "栄"], shared)
    q = chain(["本町", "宮前"], shared)
    return p, q, shared


p, q, shared = example()
res, mv = find_join(p, q, trace=True)
assert res is shared and mv == 6

# いろいろな長さのリストで，合流の要素（合流しなければ未定義）を正しく返すことを確かめる
random.seed(1)
for _ in range(300):
    tail = chain(["x"] * random.randint(0, 3)) if random.random() < 0.8 else None
    p0 = chain(["y"] * random.randint(0, 4), tail)
    q0 = chain(["y"] * random.randint(0, 4), tail)
    if p0 is None or q0 is None:
        continue
    # 正しい答え：q のリストの要素の集合に入っている，p 側の最初の要素
    ids = set()
    e = q0
    while e is not None:
        ids.add(id(e))
        e = e.next
    e = p0
    while e is not None and id(e) not in ids:
        e = e.next
    assert find_join(p0, q0)[0] is e

CHOICES = {
    "ア": ("lenQ − lenP", "p と q が同じ要素を参照している", "6"),
    "イ": ("lenP − lenQ", "p.name と q.name が等しい", "2"),
    "ウ": ("lenP − lenQ", "p と q が同じ要素を参照している", "4"),
    "エ": ("lenP − lenQ", "p と q が同じ要素を参照している", "6"),
    "オ": ("0", "p と q が同じ要素を参照している", "8"),
}


def run(a, b):
    p, q, shared = example()
    r, m = find_join(p, q, a, b)
    return r is shared, r, m


# ア：短い方（q）を先に進めると，合流の要素を見逃して未定義を返す（moves は 6）
ok, r, m = run("lenQ − lenP", "p と q が同じ要素を参照している")
assert not ok and r is None and str(m) == CHOICES["ア"][2]
# イ：名前が等しいことで判定すると，合流の手前の別の「本町」で止まる
ok, r, m = run("lenP − lenQ", "p.name と q.name が等しい")
assert not ok and r.name == "本町" and str(m) == CHOICES["イ"][2]
# ウ：両方を進めるのを1回と数えた値（2 + 2 × 1）
assert CHOICES["ウ"][2] == str(2 + 2 * 1)
# オ：差の分を進めずに始めると，合流を見逃して未定義を返す
ok, r, m = run("0", "p と q が同じ要素を参照している")
assert not ok and r is None and str(m) == CHOICES["オ"][2]
# 正しく合流の要素を返し，c も一致するのはエだけ
good = [k for k, (a, b, c) in CHOICES.items() if run(a, b)[0] and str(run(a, b)[2]) == c]
assert good == ["エ"], good
