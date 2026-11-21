"""
alg-0215（値の順に並んだ環状の単方向リストへの挿入：最大の値と最小の値のつなぎ目の扱い）の
トレース表を作るプログラム。
環状のリスト 5 → 8 → 12 → 15 → 2 →（5 に戻る）で，値が 8 の要素を start として insert(start, 1) を動かし，
do-while の繰返しの1回ごとに，p.val・p.next.val・どちらの条件が成り立ったか・found・繰返しの後の p.val を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たし，誤りの選択肢が，よくある間違いをしたときの
結果であることを assert で確かめます（print はしません）。
"""
import itertools
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = None


def make_ring(vals):
    elems = [ListElement(v) for v in vals]
    for k, e in enumerate(elems):
        e.next = elems[(k + 1) % len(elems)]
    return elems


# 空欄 a の候補
CONDS = {
    "(p.val > p.next.val) and ((x ≧ p.val) or (x ≦ p.next.val))":
        lambda p, x: p.val > p.next.val and (x >= p.val or x <= p.next.val),
    "(p.val > p.next.val) and (x ≧ p.val)":
        lambda p, x: p.val > p.next.val and x >= p.val,
    "(x ≧ p.val) or (x ≦ p.next.val)":
        lambda p, x: x >= p.val or x <= p.next.val,
}
CORRECT_A = "(p.val > p.next.val) and ((x ≧ p.val) or (x ≦ p.next.val))"


def insert(start, x, a, swap=False, trace=False):
    """問題のプログラムどおり。swap=True は参照の付替えの順序を逆にした誤り"""
    p = start
    e = ListElement(x)
    found = False
    count = 0
    while True:  # do ～ while
        count += 1
        pv, nv = p.val, p.next.val
        if p.val <= x <= p.next.val:
            found = True
            which = "1つ目の条件"
        elif CONDS[a](p, x):
            found = True
            which = "a の条件"
        else:
            p = p.next
            which = "どちらも不成立"
        if trace:
            emit([count, pv, nv, which, "true" if found else "false", p.val])
        if not (found is False and p is not start):
            break
        if count > 100:
            raise RuntimeError("終わらない")
    if swap:
        p.next = e
        e.next = p.next
    else:
        e.next = p.next
        p.next = e


def walk(elem, k):
    out = []
    for _ in range(k):
        out.append(elem.val)
        elem = elem.next
    return " → ".join(str(v) for v in out)


VALS = [5, 8, 12, 15, 2]


def result(a, swap=False, trace=False):
    ring = make_ring(VALS)
    insert(ring[1], 1, a, swap=swap, trace=trace)  # start は値が 8 の要素
    return walk(ring[0], 6)  # 値が 5 の要素から6個


CORRECT = result(CORRECT_A, trace=True)
assert CORRECT == "5 → 8 → 12 → 15 → 1 → 2"

CHOICES = {
    "ア": ("(p.val > p.next.val) and (x ≧ p.val)", "5 → 8 → 1 → 12 → 15 → 2"),
    "イ": ("(x ≧ p.val) or (x ≦ p.next.val)", "5 → 8 → 1 → 12 → 15 → 2"),
    "ウ": (CORRECT_A, "5 → 8 → 12 → 15 → 2 → 1"),
    "エ": (CORRECT_A, "5 → 8 → 12 → 15 → 1 → 2"),
    "オ": (CORRECT_A, "5 → 8 → 12 → 15 → 1 → 1"),
}
assert result(CHOICES["ア"][0]) == CHOICES["ア"][1]  # 最小以下の側を忘れて一巡し，start の後に入れた
assert result(CHOICES["イ"][0]) == CHOICES["イ"][1]  # つなぎ目かどうかを調べずに入れた
assert result(CORRECT_A, swap=True) == CHOICES["オ"][1]  # 参照の付替えの順序を逆にした


# 正解の一意性：a が仕様どおり（挿入後も，最小の要素からたどると昇順に並ぶ）であることを
# 多くのリスト・x・start で確かめ，かつ b がこのプログラムの結果と一致するのは「エ」だけ
def a_is_correct(a):
    for n in range(1, 6):
        for vals in itertools.combinations_with_replacement(range(1, 6), n):
            for x in range(0, 7):
                for s in range(n):
                    ring = make_ring(list(vals))
                    insert(ring[s], x, a)
                    # 一周分を集め，どこかから始めると昇順になっていればよい
                    e, seq = ring[0], []
                    for _ in range(n + 1):
                        seq.append(e.val)
                        e = e.next
                    if e is not ring[0]:
                        return False
                    if not any(sorted(seq) == seq[k:] + seq[:k] for k in range(n + 1)):
                        return False
    return True


assert [k for k, (a, b) in CHOICES.items() if a_is_correct(a) and b == CORRECT] == ["エ"]
