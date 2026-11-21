"""
alg-0231（単方向リストの隣り合う2要素ずつの入替え：参照の付替え）のトレース表を作るプログラム。
空欄 a，b に正解（second　と　first）を入れて，値が 1，2，3，4，5 の順に並んだリストで手続 swapPairs を動かし，
組を一つ入れ替えるたびに（繰返しの1回の終わりに），入れ替えた組の値・listHead の値・prev の値・first の値・
その時点で先頭からたどった並びを，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，2個ずつ入れ替えた正しい並びと一致し，
誤りの選択肢が，それぞれのよくある間違いから出てくる並びであることを assert で確かめます（print はしません）。
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = None


class Loop(Exception):
    """繰返しが終わらない（参照が一巡している）ときの印"""


def build(values):
    head = None
    for v in reversed(values):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def walk(head, limit=100):
    out = []
    p = head
    while p is not None:
        out.append(p.val)
        p = p.next
        if len(out) > limit:
            raise Loop()
    return out


def fmt(head):
    try:
        return "，".join(str(v) for v in walk(head))
    except Loop:
        return "一巡して終わらない"


def swap_pairs(values, a, b, update_head=True, trace=False):
    """
    問題の手続 swapPairs を，空欄 a（prev.next ← の右辺），b（prev ← の右辺）を差し替えられるようにして動かす。
    update_head=False は「先頭の参照 listHead を更新し忘れた」ときの動き。戻り値は先頭からたどった並び。
    """
    list_head = build(values)
    prev = None
    first = list_head
    steps = 0
    while first is not None and first.next is not None:
        steps += 1
        if steps > 1000:
            return "swapPairs の繰返しが終わらない"
        second = first.next
        first.next = second.next
        second.next = first
        if prev is None:
            if update_head:
                list_head = second
        else:
            prev.next = second if a == "second" else first
        if b == "first":
            prev = first
        elif b == "second":
            prev = second
        else:  # "first.next"
            prev = first.next
        first = first.next
        if trace:
            emit([f"{second.val}，{first_val(second)}", list_head.val, val(prev), val(first), fmt(list_head)])
    return fmt(list_head)


def first_val(second):
    return second.next.val


def val(e):
    return "未定義" if e is None else e.val


def expected(values):
    out = list(values)
    for i in range(0, len(out) - 1, 2):
        out[i], out[i + 1] = out[i + 1], out[i]
    return "，".join(str(v) for v in out)


VALUES = [1, 2, 3, 4, 5]
CORRECT = swap_pairs(VALUES, "second", "first", trace=True)
assert CORRECT == "2，1，4，3，5" == expected(VALUES)

CHOICES = {
    "ア": ("first", "first", "2，1，3，5"),
    "イ": ("second", "second", "2，4，3，5"),
    "ウ": ("second", "first", "2，1，4，3，5"),
    "エ": ("second", "first", "1，4，3，5"),
    "オ": ("second", "first.next", "swapPairs の繰返しが終わらない"),
}
# 誤りの選択肢の並びが，それぞれの間違いから出てくることを確かめる
assert swap_pairs(VALUES, "first", "first") == CHOICES["ア"][2]  # 付け替える参照を誤って要素 4 が抜ける
assert swap_pairs(VALUES, "second", "second") == CHOICES["イ"][2]  # prev が組の後ろの要素を指さない
assert swap_pairs(VALUES, "second", "first", update_head=False) == CHOICES["エ"][2]  # 先頭の更新を忘れた
assert swap_pairs(VALUES, "second", "first.next") == CHOICES["オ"][2]  # prev を進め過ぎた


def program_ok(a, b):
    rnd = random.Random(231)
    cases = [list(range(1, n + 1)) for n in range(0, 9)]
    cases += [[rnd.randint(1, 9) for _ in range(rnd.randint(0, 10))] for _ in range(100)]
    for c in cases:
        try:
            if swap_pairs(c, a, b) != expected(c):
                return False
        except AttributeError:
            return False
    return True


ok = [k for k, (a, b, c) in CHOICES.items() if program_ok(a, b) and swap_pairs(VALUES, a, b) == c]
assert ok == ["ウ"], ok
