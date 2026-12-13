"""
alg-0279（単方向リストを逆順にする：三つの変数による参照の付替えの順序）のトレース表を作るプログラム。
空欄 a，b，c に正解（nxt ← cur.next，cur.next ← prev，prev ← cur の順）を入れて，
リスト 1 → 2 → 3 → 4 について関数 reverse を動かし，while の繰返しの1回ごとに，
その回を終えた後の prev・cur が参照する要素の値，prev からたどった並び，cur からたどった並びを，
トレース表の1行として出力します。
あわせて，三つの文の6通りの並べ方のうち，正しく逆順になるのが正解（カ）だけであることを
assert で確かめます（print はしません）。
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, v):
        self.val = v
        self.next = None


def build(values):
    head = None
    for v in reversed(values):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def to_list(e, limit=30):
    out = []
    while e is not None and len(out) < limit:
        out.append(e.val)
        e = e.next
    return out


class Undefined(Exception):
    """未定義の変数のメンバを参照した（実行時のエラー）"""


P, Q, R = "nxt ← cur.next", "cur.next ← prev", "prev ← cur"


def chain(e):
    return " → ".join(map(str, to_list(e))) if e is not None else "（なし）"


def reverse(head, order, trace=False, max_loop=50):
    prev, cur, nxt = None, head, None
    loops = 0
    while cur is not None:
        loops += 1
        if loops > max_loop:
            return "終わらない"
        for stmt in order:
            if stmt == P:
                nxt = cur.next
            elif stmt == Q:
                cur.next = prev
            else:
                prev = cur
        cur = nxt
        if trace:
            emit([loops, prev.val, "未定義" if cur is None else cur.val, chain(prev), chain(cur)])
    return prev


DATA = [1, 2, 3, 4]
assert to_list(reverse(build(DATA), (P, Q, R), trace=True)) == [4, 3, 2, 1]

# 解答群の並び：a の文ごとにまとめる（prev ← cur，cur.next ← prev，nxt ← cur.next の順）
CHOICES = {
    "ア": (R, Q, P), "イ": (R, P, Q),
    "ウ": (Q, R, P), "エ": (Q, P, R),
    "オ": (P, R, Q), "カ": (P, Q, R),
}


def ok(order):
    rnd = random.Random(279)
    for _ in range(200):
        vals = [rnd.randint(1, 9) for _ in range(rnd.randint(0, 6))]
        res = reverse(build(vals), order)
        if res == "終わらない" or to_list(res) != vals[::-1]:
            return False
    return True


assert [k for k, v in CHOICES.items() if ok(v)] == ["カ"]


def result(order):
    """1 → 2 → 3 → 4 での結果（戻り値からたどった並び。同じ要素を回り続けるときは最初の数個）"""
    res = reverse(build(DATA), order)
    return res if res == "終わらない" else to_list(res, limit=4)


# 誤りの並べ方の結果（choiceNotes の根拠）
assert result(CHOICES["ア"]) == "終わらない"      # cur.next が cur 自身になった後で nxt に取るので，cur が進まない
assert result(CHOICES["イ"]) == [4, 4, 4, 4]      # 各要素の next が自分自身になる（nxt は先に取ってあるので最後まで進む）
assert result(CHOICES["ウ"]) == [1]               # cur.next を先に未定義に書き換えたので，nxt が未定義になり1回で終わる
assert result(CHOICES["エ"]) == [1]
assert result(CHOICES["オ"]) == [4, 4, 4, 4]
